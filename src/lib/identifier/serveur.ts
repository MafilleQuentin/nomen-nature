// Identification d'une plante par notre serveur (lot 9, QUE-39 ; décisions du 02.12.2026) : le
// formulaire de la page (POST /fr/identifier) arrive ici ; on vérifie les photos, la limite du
// visiteur (20 par jour) et le quota du jour de Pl@ntNet, puis on appelle Pl@ntNet avec la clé
// secrète (`PLANTNET_CLE`, jamais envoyée au navigateur). Rien n'est gardé : ni les photos, ni
// l'adresse IP (seulement son empreinte du jour, dans le compteur, effacée à minuit UTC), ni la
// réponse. Sans clé : « Bientôt disponible » ; en local sans clé, des réponses d'essai (tests).
import { env } from "cloudflare:workers";
import type { Langue } from "../../i18n/langues.ts";
import { adresseEspece } from "../especes/adresse.ts";
import { nomAffiche } from "../especes/affichage.ts";
import { lireFiche } from "../especes/serveur.ts";
import {
  adresseIdentification,
  corpsIdentification,
  deBase64,
  DELAI,
  jourUtc,
  LIMITE_VISITEUR,
  lireIssue,
  MAX_ENVOI,
  reponseEssai,
  SEUIL_QUOTA,
  verifierPhotos,
  type ErreurEnvoi,
  type IssuePlantnet,
  type PhotoEnvoyee,
  type Proposition,
  type ReponsePlantnet,
} from "./plantnet.ts";

export type ResultatIdentification =
  | { etat: "bientot" }
  | { etat: "invalide"; erreur: ErreurEnvoi }
  | { etat: "limite"; raison: "visiteur" | "quota" }
  | { etat: "non-reconnue" }
  | { etat: "indisponible" }
  | { etat: "resultats"; propositions: PropositionAffichee[]; photos: PhotoEnvoyee[] };

/** Proposition de Pl@ntNet reliée à notre fiche, si on en a une (QUE-40). */
export interface PropositionAffichee extends Proposition {
  fiche?: { adresse: string; nom: string; groupe: string; famille: string; uicn: string } | undefined;
}

/** Notre fiche de chaque proposition (adresse tirée du nom latin), pour son nom, son groupe et son statut. */
async function relierAuxFiches(propositions: Proposition[], langue: Langue, origine: URL): Promise<PropositionAffichee[]> {
  return Promise.all(
    propositions.map(async (p) => {
      const trouvee = await lireFiche(adresseEspece(p.nomLatin), origine).catch(() => undefined);
      if (!trouvee) return p;
      const { fiche } = trouvee;
      return {
        ...p,
        fiche: { adresse: fiche.adresse, nom: nomAffiche(fiche, langue), groupe: fiche.groupe, famille: fiche.famille, uicn: fiche.uicn || "NE" },
      };
    }),
  );
}

/** Empreinte du visiteur pour la journée : HMAC-SHA-256 de son adresse IP et du jour (rien de lisible). */
export async function empreinte(ip: string, jour: string, secret: string): Promise<string> {
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", cle, new TextEncoder().encode(`${jour}|${ip}`)));
  return [...signature].map((o) => o.toString(16).padStart(2, "0")).join("");
}

/** Photos et parties envoyées par le formulaire, ou une erreur d'envoi. */
async function lireEnvoi(requete: Request): Promise<PhotoEnvoyee[] | ErreurEnvoi> {
  if (Number(requete.headers.get("content-length") ?? 0) > MAX_ENVOI) return "poids";
  let donnees: FormData;
  try {
    donnees = await requete.formData();
  } catch {
    return "aucune";
  }
  // Photos déjà envoyées, renvoyées par la page des résultats (QUE-40), puis les nouvelles.
  const gardees = donnees
    .getAll("photo_gardee")
    .filter((g): g is string => typeof g === "string")
    .map((g, i) => ({ nom: donnees.getAll("photo_gardee_nom")[i]?.toString() || `photo-${i + 1}.jpg`, octets: deBase64(g) ?? new Uint8Array() }));
  const fichiers = donnees.getAll("photo").filter((f): f is File => typeof f !== "string");
  const nouvelles = await Promise.all(fichiers.map(async (f) => ({ nom: f.name || "photo", octets: new Uint8Array(await f.arrayBuffer()) })));
  const photos = [...gardees, ...nouvelles];
  return verifierPhotos(
    photos,
    donnees.getAll("partie").filter((p): p is string => typeof p === "string"),
  );
}

/** Réponse de Pl@ntNet (statut et corps), ou undefined s'il ne répond pas à temps. */
async function demanderPlantnet(cle: string, langue: Langue, photos: PhotoEnvoyee[]): Promise<{ statut: number; corps?: ReponsePlantnet } | undefined> {
  try {
    const reponse = await fetch(adresseIdentification(cle, langue), {
      method: "POST",
      body: corpsIdentification(photos),
      signal: AbortSignal.timeout(DELAI),
      cache: "no-store",
    });
    if (reponse.status !== 200) return { statut: reponse.status };
    return { statut: 200, corps: (await reponse.json()) as ReponsePlantnet };
  } catch {
    return undefined;
  }
}

export async function identifier(requete: Request, langue: Langue): Promise<ResultatIdentification> {
  const cle = env.PLANTNET_CLE;
  // En local sans clé : réponses d'essai choisies par le nom de la photo, sans les compteurs
  // (« limite… » simule la limite du visiteur) ; voir reponseEssai.
  const essai = !cle && env.ENVIRONNEMENT === "local";
  const compteurs = env.COMPTEUR_IDENTIFICATIONS;
  if (!essai && (!cle || !compteurs)) return { etat: "bientot" };

  const photos = await lireEnvoi(requete);
  if (typeof photos === "string") return { etat: "invalide", erreur: photos };
  const origine = new URL(requete.url);
  const conclure = async (issue: IssuePlantnet): Promise<ResultatIdentification> =>
    issue.etat === "quota"
      ? { etat: "limite", raison: "quota" }
      : issue.etat === "resultats"
        ? { etat: "resultats", propositions: await relierAuxFiches(issue.propositions, langue, origine), photos }
        : issue;

  if (essai || !cle || !compteurs) {
    const nom = photos[0]?.nom.toLowerCase() ?? "";
    if (nom.startsWith("limite")) return { etat: "limite", raison: "visiteur" };
    const reponse = reponseEssai(nom);
    return conclure(lireIssue(reponse.statut, reponse.corps));
  }

  // Quota du jour de Pl@ntNet presque épuisé : « Reviens demain », sans l'appeler.
  const jour = jourUtc();
  const quota = compteurs.get(compteurs.idFromName("quota"));
  const restant = await quota.restant(jour);
  if (restant !== undefined && restant < SEUIL_QUOTA) return { etat: "limite", raison: "quota" };

  // 20 identifications par jour et par visiteur.
  const ip = requete.headers.get("CF-Connecting-IP") ?? "inconnue";
  const visiteur = compteurs.get(compteurs.idFromName(`visiteur:${await empreinte(ip, jour, cle)}`));
  if (!(await visiteur.reserver(jour, LIMITE_VISITEUR)).accepte) return { etat: "limite", raison: "visiteur" };

  const reponse = await demanderPlantnet(cle, langue, photos);
  const issue = reponse ? lireIssue(reponse.statut, reponse.corps) : ({ etat: "indisponible" } as const);
  if (issue.etat === "quota") await quota.noterRestant(jour, 0);
  if (issue.etat === "resultats" && issue.restant !== undefined) await quota.noterRestant(jour, issue.restant);
  return conclure(issue);
}
