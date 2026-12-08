// Lecture des données d'une fiche espèce par le serveur (Worker Cloudflare), lot 4, QUE-22.
//
// - Fichier de fiches : lu dans les fichiers du site (/donnees/fiches/<n>.json) par le
//   binding ASSETS, sans requête vers l'extérieur ; les derniers fichiers lus restent en
//   mémoire tant que le Worker tourne (lecture et analyse évitées pour les fiches voisines).
// - Résumé Wikipédia : API REST de Wikipédia, appelée par notre serveur (le navigateur du
//   visiteur ne contacte pas Wikipédia). En cas d'échec ou de lenteur, la fiche s'affiche
//   sans résumé.
// - GBIF (fiche courte, QUE-23) : année de la dernière observation (API des cartes, avec notre
//   identifiant du Catalogue of Life) et page de l'espèce sur gbif.org (recherche du nom).
//   Même principe : appelés par notre serveur, et la fiche s'affiche sans eux en cas d'échec.
// - Photos des listes d'espèces (QUE-47) : même appel à Commons, pour toute la liste (avecImages).
// - Photos (QUE-24) : auteur et licence demandés à l'API de Commons (un seul appel pour la fiche
//   et ses espèces proches) ; sinon, une photo d'observation d'iNaturalist publiée par GBIF.
// - Galerie (QUE-48) : photos d'observations d'iNaturalist publiées par GBIF, sous licence libre
//   (v1.2.2 ; l'API d'iNaturalist répond « 429 » aux serveurs de Cloudflare).
// - Cache (QUE-26) : chaque réponse réussie est gardée dans le cache de Cloudflare : Commons,
//   iNaturalist (qui demande 60 requêtes par minute au plus) et la page GBIF 30 jours, Wikipédia
//   7 jours, la carte et la dernière observation un jour.
import * as Sentry from "@sentry/cloudflare";
import { env } from "cloudflare:workers";
import type { Langue } from "../../i18n/langues.ts";
import type { LigneResultat } from "../recherche/resultats.ts";
import { cheminDuFichier, trouverFiche, type FichierFiches } from "./fiche.ts";
import { imageLigne } from "./image-ligne.ts";
import {
  apercuCommons,
  nomCommons,
  observationsUtiles,
  photosDesObservations,
  relaisCommons,
  srcsetCommons,
  texteBrut,
  type ObservationGbif,
  type Photo,
} from "./photos.ts";

export const AGENT = "NomenNature/0.8 (+https://nomenature.org)";
const UN_JOUR = 24 * 3600;
const SEPT_JOURS = 7 * UN_JOUR;
const TRENTE_JOURS = 30 * UN_JOUR;

/** Cache de Cloudflare (absent hors du Worker : tests, construction). */
function cacheCloudflare(): Cache | undefined {
  return typeof caches !== "undefined" && "default" in caches ? (caches as unknown as { default: Cache }).default : undefined;
}

/** Réponse JSON d'une API, ou la raison de l'échec (code HTTP et début de la réponse, délai, erreur). */
type ResultatJson<T> = { donnees: T; echec?: undefined } | { donnees?: undefined; echec: string };

/**
 * Réponse JSON d'une API, gardée `duree` secondes dans le cache de Cloudflare (seulement les
 * réponses réussies). Délai de 2,5 s par défaut (`delai`, en millisecondes). Avec `reduire`, le cache garde seulement la réponse réduite
 * (sous une autre clé), pour les grosses réponses dont peu de champs servent.
 */
async function lireJson<T, R = T>(adresse: string, duree: number, reduire?: (donnees: T) => R, delai = 2500): Promise<ResultatJson<R>> {
  const cache = cacheCloudflare();
  const cle = reduire ? `${adresse}&nomen-nature=reduit` : adresse;
  try {
    const connue = await cache?.match(cle);
    if (connue) return { donnees: (await connue.json()) as R };
    const reponse = await fetch(adresse, { headers: { "User-Agent": AGENT, Accept: "application/json" }, signal: AbortSignal.timeout(delai) });
    const texte = await reponse.text();
    if (!reponse.ok) return { echec: `HTTP ${reponse.status} : ${texte.replace(/\s+/g, " ").slice(0, 120)}` };
    const donnees = reduire ? reduire(JSON.parse(texte) as T) : (JSON.parse(texte) as R);
    const garde = reduire ? JSON.stringify(donnees) : texte;
    await cache?.put(cle, new Response(garde, { headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${duree}` } }));
    return { donnees };
  } catch (erreur) {
    const nom = erreur instanceof Error ? erreur.name : "erreur";
    return { echec: nom === "TimeoutError" ? `délai de ${(delai / 1000).toLocaleString("fr")} s dépassé` : `${nom} : ${erreur instanceof Error ? erreur.message.slice(0, 120) : String(erreur)}` };
  }
}

/** Réponse JSON d'une API (voir lireJson), ou undefined en cas d'échec. */
export async function jsonEnCache<T>(adresse: string, duree = TRENTE_JOURS): Promise<T | undefined> {
  return (await lireJson<T>(adresse, duree)).donnees;
}

const DIX_MINUTES = 10 * 60 * 1000;
let dernierSignalement = 0;

/**
 * Signale à Sentry un appel qui a échoué pour les photos des observations (v1.2.1 : c'est ainsi
 * qu'on a vu qu'iNaturalist répondait « 429 » aux serveurs de Cloudflare). Au plus un message
 * toutes les 10 minutes par instance du Worker, pour ne pas épuiser le quota de Sentry. Le message
 * ne contient que l'appel (nom latin d'une espèce) et la réponse reçue.
 */
function signalerEchecPhotos(appel: string, echec: string): void {
  const maintenant = Date.now();
  if (maintenant - dernierSignalement < DIX_MINUTES) return;
  dernierSignalement = maintenant;
  Sentry.captureMessage(`GBIF ne répond pas (${appel}) : ${echec}`, "warning");
}
const MAX_EN_MEMOIRE = 16;
const memoire = new Map<string, FichierFiches>();

/** Lit un fichier du site (dist/) : par le binding ASSETS en ligne, sinon par le réseau (astro dev). */
export async function lireFichierDuSite(chemin: string, origine: URL): Promise<Response> {
  const adresse = new URL(chemin, origine);
  return env?.ASSETS ? env.ASSETS.fetch(adresse) : fetch(adresse);
}

/** Un fichier de fiches (/donnees/fiches/<n>.json), gardé en mémoire. */
export async function lireFichier(chemin: string, origine: URL): Promise<FichierFiches | undefined> {
  const connu = memoire.get(chemin);
  if (connu) return connu;
  const reponse = await lireFichierDuSite(chemin, origine);
  if (!reponse.ok) return undefined;
  const fichier = (await reponse.json()) as FichierFiches;
  memoire.set(chemin, fichier);
  if (memoire.size > MAX_EN_MEMOIRE) memoire.delete(memoire.keys().next().value ?? "");
  return fichier;
}

/** La fiche d'une adresse et ses espèces proches, ou undefined si elle n'existe pas. */
export async function lireFiche(adresse: string, origine: URL) {
  const fichier = await lireFichier(cheminDuFichier(adresse), origine);
  return fichier ? trouverFiche(fichier, adresse) : undefined;
}

export interface Resume {
  texte: string;
  lien: string;
  langue: Langue;
}

/** Résumé de l'article Wikipédia (introduction), ou undefined ; gardé 7 jours dans le cache. */
export async function resumeWikipedia(titre: string, langue: Langue): Promise<Resume | undefined> {
  if (!titre) return undefined;
  const donnees = await jsonEnCache<{ type?: string; extract?: string; content_urls?: { desktop?: { page?: string } } }>(
    `https://${langue}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titre)}`,
    SEPT_JOURS,
  );
  if (!donnees || donnees.type === "disambiguation" || !donnees.extract) return undefined;
  return {
    texte: donnees.extract,
    lien: donnees.content_urls?.desktop?.page ?? `https://${langue}.wikipedia.org/wiki/${encodeURIComponent(titre)}`,
    langue,
  };
}

const LISTE_COL_XR = "7ddf754f-d193-4cc9-b351-99906754a03b"; // Catalogue of Life XR sur GBIF

/** Année de la dernière observation connue de GBIF, ou undefined ; gardée un jour dans le cache. */
export async function derniereObservation(id: string): Promise<number | undefined> {
  const capacites = await jsonEnCache<{ maxYear?: number }>(
    `https://api.gbif.org/v2/map/occurrence/density/capabilities.json?taxonKey=${encodeURIComponent(id)}&checklistKey=${LISTE_COL_XR}`,
    UN_JOUR,
  );
  return capacites?.maxYear;
}

interface CorrespondanceGbif {
  usageKey?: number;
  matchType?: string;
  rank?: string;
}

/** Recherche du nom exact d'une espèce chez GBIF (même adresse, donc même cache, pour le lien et les photos). */
function adresseCorrespondanceGbif(nom: string, regne: string): string {
  const parametres = new URLSearchParams({ name: nom, strict: "true" });
  if (regne) parametres.set("kingdom", regne);
  return `https://api.gbif.org/v1/species/match?${parametres}`;
}

/** Identifiant de l'espèce chez GBIF (différent du nôtre), si son nom exact est connu. */
function cleEspeceGbif(resultat: CorrespondanceGbif | undefined): number | undefined {
  return resultat?.usageKey && resultat.matchType === "EXACT" && resultat.rank === "SPECIES" ? resultat.usageKey : undefined;
}

/**
 * Page de l'espèce sur gbif.org : celle de son nom exact (identifiant de GBIF, différent du
 * nôtre), sinon la recherche de son nom.
 */
export async function lienGbif(nom: string, regne: string): Promise<string> {
  const cle = cleEspeceGbif(await jsonEnCache<CorrespondanceGbif>(adresseCorrespondanceGbif(nom, regne)));
  return cle ? `https://www.gbif.org/species/${cle}` : `https://www.gbif.org/species/search?q=${encodeURIComponent(nom)}`;
}

/**
 * Octets d'une ressource (tuile de carte), gardés `duree` secondes dans le cache de Cloudflare
 * (seulement les réponses réussies). Une réponse « 204 » (aucune donnée) donne un tableau vide.
 */
export async function octetsEnCache(adresse: string, duree = UN_JOUR): Promise<Uint8Array | undefined> {
  const cache = cacheCloudflare();
  try {
    const connue = await cache?.match(adresse);
    if (connue) return new Uint8Array(await connue.arrayBuffer());
    const reponse = await fetch(adresse, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(2500) });
    if (!reponse.ok) return undefined;
    const octets = new Uint8Array(await reponse.arrayBuffer());
    await cache?.put(adresse, new Response(octets, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": `public, max-age=${duree}` } }));
    return octets;
  } catch {
    return undefined;
  }
}

interface ReponseCommons {
  query?: {
    normalized?: { from: string; to: string }[];
    pages?: {
      title: string;
      missing?: boolean;
      imageinfo?: {
        width: number;
        height: number;
        descriptionurl: string;
        extmetadata?: Record<string, { value: string } | undefined>;
      }[];
    }[];
  };
}

/**
 * Photos Commons (auteur, licence, taille) de plusieurs fichiers en un seul appel, rangées par
 * nom de fichier tel que donné. Un fichier introuvable n'a pas d'entrée.
 */
export async function photosCommons(fichiers: string[]): Promise<Map<string, Photo>> {
  const photos = new Map<string, Photo>();
  const uniques = [...new Set(fichiers.filter(Boolean))].slice(0, 50);
  if (!uniques.length) return photos;
  const parametres = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "imageinfo",
    iiprop: "size|extmetadata|url",
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl",
    titles: uniques.map((f) => `File:${f}`).join("|"),
  });
  const reponse = await jsonEnCache<ReponseCommons>(`https://commons.wikimedia.org/w/api.php?${parametres}`);
  const pages = new Map((reponse?.query?.pages ?? []).map((p) => [p.title, p]));
  const normalises = new Map((reponse?.query?.normalized ?? []).map((n) => [n.from, n.to]));
  for (const fichier of uniques) {
    const titre = `File:${fichier}`;
    const info = pages.get(normalises.get(titre) ?? titre)?.imageinfo?.[0];
    if (!info) continue;
    const meta = info.extmetadata ?? {};
    const moyenne = info.width >= 500 ? 500 : 330;
    photos.set(fichier, {
      source: "commons",
      src: relaisCommons(fichier, moyenne),
      srcset: srcsetCommons(fichier, info.width),
      srcsetCarte: srcsetCommons(fichier, info.width, 500),
      vignette: relaisCommons(fichier, 120),
      apercu: apercuCommons(fichier, info.width),
      largeur: info.width,
      hauteur: info.height,
      auteur: texteBrut(meta["Artist"]?.value ?? "") || "Wikimedia Commons",
      licence: texteBrut(meta["LicenseShortName"]?.value ?? "", 40),
      lienLicence: meta["LicenseUrl"]?.value ?? "",
      page: info.descriptionurl || `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(nomCommons(fichier))}`,
    });
  }
  return photos;
}

/**
 * Lignes d'une liste d'espèces avec leur photo Commons (QUE-47) : auteur et licence en un seul
 * appel à Commons pour toute la liste (50 au plus). Une ligne sans photo connue, ou si Commons ne
 * répond pas, reste sans image (courbes de niveau sur téléphone, pas d'aperçu sur ordinateur).
 */
export async function avecImages(lignes: LigneResultat[], langue: Langue): Promise<LigneResultat[]> {
  const photos = await photosCommons(lignes.map((l) => l.photo ?? ""));
  return lignes.map((l) => {
    const photo = l.photo ? photos.get(l.photo) : undefined;
    return l.photo && photo ? { ...l, image: imageLigne(l.photo, photo, langue) } : l;
  });
}

/** Jeu de données des observations « de recherche » d'iNaturalist sur GBIF. */
const JEU_INATURALIST = "50c9509d-22c7-4a22-a47d-8c48425ef4a7";
/** Licences des observations demandées à GBIF (la licence de chaque photo est vérifiée ensuite). */
const LICENCES_GBIF = ["CC0_1_0", "CC_BY_4_0", "CC_BY_NC_4_0"];

/**
 * Délai de la recherche d'observations : la plus lourde (700 Ko pour 100 observations) ; une
 * première recherche pour une espèce peut dépasser 2,5 s chez GBIF (Sentry, 08.12.2026).
 */
const DELAI_OBSERVATIONS = 5000;

interface ReponseObservationsGbif {
  results?: ObservationGbif[];
}

/**
 * Photos d'observations d'iNaturalist publiées par GBIF (v1.2.2) : photo de secours (QUE-24) et
 * galerie (QUE-48). L'API d'iNaturalist répond « 429, trop de requêtes » aux serveurs de
 * Cloudflare, celle de GBIF non. Deux appels gardés 30 jours dans le cache : le nom de l'espèce
 * chez GBIF (le même que pour le lien vers GBIF) et 100 de ses observations avec photo (réduites
 * aux observations montrables, voir observationMontrable : sans animal mort ni simple trace).
 * undefined si GBIF n'a pas répondu (échec signalé à Sentry).
 */
export async function photosObservations(nom: string, regne: string): Promise<Photo[] | undefined> {
  const correspondance = await lireJson<CorrespondanceGbif>(adresseCorrespondanceGbif(nom, regne), TRENTE_JOURS);
  if (!correspondance.donnees) {
    signalerEchecPhotos(`nom de ${nom}`, correspondance.echec ?? "");
    return undefined;
  }
  const cle = cleEspeceGbif(correspondance.donnees);
  if (!cle) return [];
  const parametres = new URLSearchParams({ taxonKey: String(cle), datasetKey: JEU_INATURALIST, mediaType: "StillImage", limit: "100" });
  for (const licence of LICENCES_GBIF) parametres.append("license", licence);
  const observations = await lireJson<ReponseObservationsGbif, ObservationGbif[]>(
    `https://api.gbif.org/v1/occurrence/search?${parametres}`,
    TRENTE_JOURS,
    (reponse) => observationsUtiles(reponse.results ?? []),
    DELAI_OBSERVATIONS,
  );
  if (!observations.donnees) {
    signalerEchecPhotos(`observations de ${nom}`, observations.echec ?? "");
    return undefined;
  }
  return photosDesObservations(observations.donnees);
}
