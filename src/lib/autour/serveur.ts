// Page « Autour de moi » (lot 8, QUE-35 et QUE-36 ; décisions du 30.11.2026), rendue par notre
// serveur : ce que demande l'adresse (src/lib/autour/page.ts), complété par les fichiers des villes
// du paquet de données (villes trouvées, nom du lieu) et, pour un lieu, par les espèces observées
// autour (GBIF, croisé avec les listes du mois) et par sa carte (fond OpenStreetMap, QUE-53). Le
// lieu n'est jamais enregistré : pages sans cache (no-store), non indexées, sans « referrer », aucun
// journal des requêtes (wrangler.jsonc), et les réponses de GBIF ne sont gardées dans aucun cache.
// Seuls les morceaux du fond de carte sont gardés (fond-serveur.ts), communs à tous les visiteurs.
import type { Langue } from "../../i18n/langues.ts";
import { t } from "../../i18n/textes.ts";
import { especesDuPays } from "../carte/especes-pays.ts";
import { lireTuile } from "../carte/mvt.ts";
import type { FichierListe } from "../carte/panneau.ts";
import { nomDuPays } from "../carte/panneau.ts";
import { lireJson, paysDesListes } from "../carte/serveur.ts";
import { nomAffiche } from "../especes/affichage.ts";
import { AGENT, avecImages } from "../especes/serveur.ts";
import { lienEspece } from "../liens.ts";
import { nomsSurCarte } from "./fond.ts";
import { lieuxDuFond } from "./fond-serveur.ts";
import {
  adresseChoixAutour,
  adresseObservation,
  adresseRecherche,
  adresseTuileLocale,
  especesAutour,
  especesFloutees,
  etiquetteZone,
  informationEspece,
  lireChoixAutour,
  nombreEspeces,
  pointsDuCercle,
  positionObservee,
  pucesGroupesAutour,
  pucesRayon,
  RAYONS,
  tuilesDuCercle,
  vueLocale,
  PAS,
  type EspeceAutour,
  type PointLocal,
  type Rayon,
  type ReponseRecherche,
  type ZoneFloue,
} from "./especes.ts";
import { lireDemande, type DemandeAutour, type EspecesProches, type VilleTrouvee } from "./page.ts";
import { adressePosition, formaterPosition, type Position } from "./position.ts";
import { chercherVilles, cleVille, fichierCase, fichierRecherche, villeProche, type VilleCase, type VilleRecherche } from "./villes.ts";

/** Nom d'une ville dans la langue de la page. */
const nomVille = (v: VilleRecherche | VilleCase, langue: Langue) => (langue === "fr" ? v[0] : v[1]);

/** Villes dont un nom commence par le texte tapé ; région ajoutée seulement pour départager deux homonymes. */
export async function chercherUneVille(texte: string, langue: Langue, origine: URL): Promise<VilleTrouvee[]> {
  const fichier = fichierRecherche(cleVille(texte));
  if (!fichier) return [];
  const villes = chercherVilles((await lireJson<VilleRecherche[]>(`/donnees/villes/recherche/${fichier}.json`, origine)) ?? [], texte);
  const homonymes = (v: VilleRecherche) => villes.filter((w) => nomVille(w, langue) === nomVille(v, langue) && w[2] === v[2]).length > 1;
  return villes.map((v) => ({
    nom: nomVille(v, langue),
    detail: [homonymes(v) ? v[3] : "", nomDuPays(v[2], langue)].filter(Boolean).join(", "),
    lien: adressePosition({ latitude: v[4], longitude: v[5] }, langue),
  }));
}

/** Ville qui nomme une position (« Genève », et son pays), ou rien. */
export async function villeDeLaPosition(p: Position, origine: URL): Promise<VilleCase | undefined> {
  const villes = await lireJson<VilleCase[]>(`/donnees/villes/cases/${fichierCase(p.latitude, p.longitude)}.json`, origine);
  return villes && villeProche(villes, p.latitude, p.longitude);
}

/** Réponse de GBIF, sans aucun cache (le lieu n'est jamais enregistré), ou undefined. */
async function demanderGbif(adresse: string, delai: number): Promise<Response | undefined> {
  try {
    const reponse = await fetch(adresse, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(delai), cache: "no-store" });
    return reponse.ok ? reponse : undefined;
  } catch {
    return undefined;
  }
}

/** Hexagones observés dans le cercle (tuiles de densité de GBIF) ; aucun si GBIF ne répond pas. */
async function pointsObserves(position: Position, rayon: Rayon): Promise<PointLocal[]> {
  const { tuiles, hexagones } = tuilesDuCercle(position, rayon);
  const lots = await Promise.all(
    tuiles.map(async (tuile) => {
      const reponse = await demanderGbif(adresseTuileLocale(tuile, hexagones), 6000);
      if (!reponse) return [];
      try {
        return pointsDuCercle(lireTuile(new Uint8Array(await reponse.arrayBuffer())), tuile, position, rayon);
      } catch {
        return [];
      }
    }),
  );
  return lots.flat();
}

/** Zones floues des espèces menacées observées autour : une observation de chacune, demandée à GBIF. */
async function zonesFloues(especes: EspeceAutour[], position: Position, rayon: Rayon, langue: Langue): Promise<ZoneFloue[]> {
  const zones = await Promise.all(
    especesFloutees(especes).map(async (e) => {
      const reponse = await demanderGbif(adresseObservation(e.id, position, rayon), 4000);
      try {
        const observee = reponse && positionObservee((await reponse.json()) as Parameters<typeof positionObservee>[0]);
        return observee ? [{ nom: nomAffiche(e, langue), position: observee }] : [];
      } catch {
        return [];
      }
    }),
  );
  return zones.flat();
}

/**
 * Espèces observées autour d'un lieu : les listes du mois du pays de la ville la plus proche (ou
 * du monde), croisées avec les observations de GBIF dans le rayon ; sans rayon dans l'adresse,
 * 5 km, élargi à 25 puis 100 km s'il n'y a rien.
 */
export async function chargerEspecesProches(
  url: URL,
  langue: Langue,
  position: Position,
  ville: VilleCase | undefined,
): Promise<EspecesProches | "indisponible"> {
  const choix = lireChoixAutour(url.searchParams);
  const pays = ville?.[2].toLowerCase();
  const codes = await paysDesListes(url);
  const dossier = pays && codes?.includes(pays) ? `/donnees/listes/pays/${pays}` : "/donnees/listes/monde";
  const groupes = Object.keys(t("fr").groupes);
  const fichiers = (await Promise.all(groupes.map((g) => lireJson<FichierListe>(`${dossier}/${g}.json`, url)))).filter((f): f is FichierListe => !!f);
  const connues = especesDuPays(fichiers, "observees");

  let rayon: Rayon = choix.rayon ?? RAYONS[0];
  let reponse: ReponseRecherche | undefined;
  let especes: EspeceAutour[] = [];
  for (const r of choix.rayon ? [choix.rayon] : RAYONS) {
    const brute = await demanderGbif(adresseRecherche(position, r), 8000);
    if (!brute) return "indisponible";
    try {
      reponse = (await brute.json()) as ReponseRecherche;
    } catch {
      return "indisponible";
    }
    rayon = r;
    especes = especesAutour(reponse, connues);
    if (especes.length > 0) break;
  }

  // Le fond (noms des lieux), les points et les zones floues sont demandés en même temps.
  const cadre = vueLocale(position, rayon, []);
  const [points, zones, lieux] = await Promise.all([pointsObserves(position, rayon), zonesFloues(especes, position, rayon, langue), lieuxDuFond(cadre.tuiles)]);
  const carte = vueLocale(position, rayon, points, zones);
  const filtrees = choix.groupe ? especes.filter((e) => e.groupe === choix.groupe) : especes;
  const montrees = filtrees.slice(0, choix.nombre);
  const reste = filtrees.length - montrees.length;
  return {
    rayon,
    elargi: !choix.rayon && rayon !== RAYONS[0],
    observees: nombreEspeces(reponse ?? {}),
    lignes: await avecImages(
      montrees.map((e) => ({
        nom: nomAffiche(e, langue),
        latin: e.nom,
        meta: informationEspece(e, langue),
        uicn: e.uicn,
        lien: lienEspece(e.adresse, langue),
        ...(e.photo ? { photo: e.photo } : {}),
      })),
      langue,
    ),
    total: filtrees.length,
    plus:
      reste > 0
        ? {
            lien: `${adresseChoixAutour(position, langue, { rayon: choix.rayon, groupe: choix.groupe, nombre: choix.nombre + PAS })}#especes`,
            nombre: Math.min(PAS, reste),
          }
        : undefined,
    rayons: pucesRayon(position, langue, rayon, choix.groupe),
    groupes: pucesGroupesAutour(especes, position, langue, rayon, choix.groupe),
    carte,
    nomsLieux: nomsSurCarte(lieux, carte.vue, langue, 9, carte.zones.map((z) => etiquetteZone(z.nom, z.gauche, z.haut))),
    nomCarte: ville ? nomVille(ville, langue) : formaterPosition(position),
  };
}

export async function chargerAutour(url: URL, langue: Langue): Promise<DemandeAutour> {
  const demande = lireDemande(url, langue);
  if (demande === "inconnu" || "redirection" in demande) return demande;
  if (demande.mode === "ville") return { ...demande, villes: await chercherUneVille(demande.texte, langue, url) };
  if (demande.mode === "lieu") {
    const ville = await villeDeLaPosition(demande.position, url);
    const especes = await chargerEspecesProches(url, langue, demande.position, ville);
    return { ...demande, ...(ville ? { nomLieu: nomVille(ville, langue) } : {}), especes };
  }
  return demande;
}
