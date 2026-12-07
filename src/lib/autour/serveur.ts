// Page « Autour de moi » (lot 8, QUE-35 et QUE-36 ; décisions du 30.11.2026), rendue par notre
// serveur : ce que demande l'adresse (src/lib/autour/page.ts), complété par les fichiers des villes
// du paquet de données (villes trouvées, nom du lieu) et, pour un lieu, par les espèces observées
// autour (GBIF, croisé avec les listes du mois). Le lieu n'est jamais enregistré : pages sans cache
// (no-store), non indexées, sans « referrer », aucun journal des requêtes (wrangler.jsonc), et les
// réponses de GBIF ne sont gardées dans aucun cache.
import type { Langue } from "../../i18n/langues.ts";
import { t } from "../../i18n/textes.ts";
import { CONTINENTS, dansLeCadre, type CodeContinent } from "../carte/continents.ts";
import { carteDuContinent } from "../carte/donnees.ts";
import { especesDuPays } from "../carte/especes-pays.ts";
import { lireTuile } from "../carte/mvt.ts";
import type { FichierListe } from "../carte/panneau.ts";
import { nomDuPays } from "../carte/panneau.ts";
import { continentDuPays } from "../carte/pays.ts";
import { lireJson, paysDesListes } from "../carte/serveur.ts";
import { nomAffiche } from "../especes/affichage.ts";
import { AGENT, avecImages } from "../especes/serveur.ts";
import { lienEspece } from "../liens.ts";
import {
  adresseChoixAutour,
  adresseRecherche,
  adresseTuileLocale,
  especesAutour,
  informationEspece,
  lireChoixAutour,
  nombreEspeces,
  pointsDuCercle,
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

/** Continent d'une position : celui du pays de la ville la plus proche, sinon celui dont la zone la contient. */
function continentDeLaPosition(p: Position, pays: string | undefined): CodeContinent | undefined {
  return (pays && continentDuPays(pays)) || Object.values(CONTINENTS).find((c) => dansLeCadre([p.longitude, p.latitude], c.zone))?.code;
}

/** Frontières et côtes du continent dont le cadre touche celui de la carte. */
function frontieresDansLaVue(continent: CodeContinent | undefined, vue: [number, number, number, number]) {
  if (!continent) return [];
  const [x, y, l, h] = vue;
  return carteDuContinent(continent)
    .pays.filter((p) => !p.cadre || (p.cadre[0] < x + l && p.cadre[0] + p.cadre[2] > x && p.cadre[1] < y + h && p.cadre[1] + p.cadre[3] > y))
    .map((p) => ({ chemin: p.chemin, membre: p.membre }));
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

  const carte = vueLocale(position, rayon, await pointsObserves(position, rayon));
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
    frontieres: frontieresDansLaVue(continentDeLaPosition(position, pays), carte.vue),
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
