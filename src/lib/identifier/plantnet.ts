// Identification par Pl@ntNet (lot 9, QUE-39 ; décisions du 02.12.2026) : fonctions pures, testées
// dans tests/unit/identifier.test.ts ; l'appel, la limite par visiteur et le quota du jour sont
// dans serveur.ts et compteur.ts.
//
// API (https://my.plantnet.org/doc/api/identify) : POST /v2/identify/all, de 1 à 5 images JPEG ou
// PNG (50 Mo en tout) et une partie par image (`organs`) ; une demande compte pour une
// identification ; `remainingIdentificationRequests` dans chaque réponse ; 404 « Species not
// found » si rien n'est reconnu, 429 au-delà du quota du jour. Les photos ne sont gardées qu'en
// mémoire pendant l'identification.
import type { Langue } from "../../i18n/langues.ts";
import { estPartie, MAX_OCTETS, MAX_PHOTOS, type Partie } from "./photos.ts";

export const ADRESSE_PLANTNET = "https://my-api.plantnet.org/v2/identify/all";

/** Propositions demandées à Pl@ntNet (maquette : « C'est probablement… » et trois espèces). */
export const PROPOSITIONS = 3;

/** Poids de tout l'envoi, au plus (5 photos réduites pèsent moins de 2 Mo). */
export const MAX_ENVOI = 25 * 1024 * 1024;

/** Identifications par jour et par visiteur (décision du 02.12.2026). */
export const LIMITE_VISITEUR = 20;

/** Sous ce nombre d'identifications restantes dans la journée, « Reviens demain » sans appeler Pl@ntNet. */
export const SEUIL_QUOTA = 10;

/** Délai de Pl@ntNet, en millisecondes. */
export const DELAI = 15_000;

export interface PhotoEnvoyee {
  nom: string;
  type: "image/jpeg" | "image/png";
  octets: Uint8Array;
  partie: Partie;
}

/** Type réel d'une image, d'après ses premiers octets (pas d'après ce qu'annonce le navigateur). */
export function typeDeLImage(octets: Uint8Array): PhotoEnvoyee["type"] | undefined {
  if (octets[0] === 0xff && octets[1] === 0xd8 && octets[2] === 0xff) return "image/jpeg";
  if (octets[0] === 0x89 && octets[1] === 0x50 && octets[2] === 0x4e && octets[3] === 0x47) return "image/png";
  return undefined;
}

/**
 * Partie de chaque photo : une par photo, ou la même pour toutes (formulaire sans JavaScript, un
 * seul choix) ; « auto » pour une valeur inconnue.
 */
export function partiesDesPhotos(parties: string[], nombre: number): Partie[] {
  return Array.from({ length: nombre }, (_, i) => {
    const partie = parties.length === nombre ? parties[i] : parties[0];
    return partie && estPartie(partie) ? partie : "auto";
  });
}

export type ErreurEnvoi = "aucune" | "trop" | "format" | "poids";

/** Vérifie les photos reçues : de 1 à 5, JPEG ou PNG, 10 Mo chacune au plus. */
export function verifierPhotos(photos: { nom: string; octets: Uint8Array }[], parties: string[]): PhotoEnvoyee[] | ErreurEnvoi {
  const pleines = photos.filter((p) => p.octets.length > 0);
  if (pleines.length === 0) return "aucune";
  if (pleines.length > MAX_PHOTOS) return "trop";
  const partiesPhotos = partiesDesPhotos(parties, pleines.length);
  const verifiees: PhotoEnvoyee[] = [];
  for (const [i, photo] of pleines.entries()) {
    if (photo.octets.length > MAX_OCTETS) return "poids";
    const type = typeDeLImage(photo.octets);
    if (!type) return "format";
    verifiees.push({ nom: photo.nom, type, octets: photo.octets, partie: partiesPhotos[i] ?? "auto" });
  }
  return verifiees;
}

/** Adresse de la demande (la clé est dans l'adresse, comme le veut Pl@ntNet ; jamais envoyée au navigateur). */
export function adresseIdentification(cle: string, langue: Langue, base = ADRESSE_PLANTNET): string {
  const parametres = new URLSearchParams({ "api-key": cle, lang: langue, "nb-results": String(PROPOSITIONS) });
  return `${base}?${parametres}`;
}

/** Corps de la demande : chaque image suivie de sa partie, dans le même ordre. */
export function corpsIdentification(photos: PhotoEnvoyee[]): FormData {
  const corps = new FormData();
  for (const photo of photos) {
    corps.append("images", new Blob([photo.octets as Uint8Array<ArrayBuffer>], { type: photo.type }), photo.nom);
    corps.append("organs", photo.partie);
  }
  return corps;
}

/** Réponse de Pl@ntNet (seulement ce qui sert). */
export interface ReponsePlantnet {
  results?: {
    score?: number;
    species?: {
      scientificNameWithoutAuthor?: string;
      commonNames?: string[];
      family?: { scientificNameWithoutAuthor?: string };
    };
    gbif?: { id?: string | number };
  }[];
  remainingIdentificationRequests?: number;
}

export interface Proposition {
  /** Confiance, de 0 à 1. */
  score: number;
  nomLatin: string;
  /** Premier nom courant donné par Pl@ntNet dans la langue demandée, s'il y en a un. */
  nomCourant: string;
  famille: string;
}

/** Les propositions de Pl@ntNet, de la plus probable à la moins probable. */
export function propositions(reponse: ReponsePlantnet): Proposition[] {
  return (reponse.results ?? [])
    .flatMap((r) => {
      const nomLatin = r.species?.scientificNameWithoutAuthor?.trim();
      if (!nomLatin) return [];
      return [
        {
          score: Math.max(0, Math.min(1, r.score ?? 0)),
          nomLatin,
          nomCourant: r.species?.commonNames?.[0]?.trim() ?? "",
          famille: r.species?.family?.scientificNameWithoutAuthor ?? "",
        },
      ];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, PROPOSITIONS);
}

/** Issue d'une demande à Pl@ntNet, ramenée aux états de la page (QUE-40). */
export type IssuePlantnet =
  { etat: "resultats"; propositions: Proposition[]; restant: number | undefined } | { etat: "non-reconnue" } | { etat: "quota" } | { etat: "indisponible" };

/** Lit la réponse de Pl@ntNet : 404 = plante non reconnue, 429 = quota du jour épuisé. */
export function lireIssue(statut: number, corps: ReponsePlantnet | undefined): IssuePlantnet {
  if (statut === 404) return { etat: "non-reconnue" };
  if (statut === 429) return { etat: "quota" };
  if (statut !== 200 || !corps) return { etat: "indisponible" };
  const liste = propositions(corps);
  if (liste.length === 0) return { etat: "non-reconnue" };
  return { etat: "resultats", propositions: liste, restant: corps.remainingIdentificationRequests };
}

/** Jour UTC (le quota de Pl@ntNet repart à minuit UTC). */
export const jourUtc = (date = new Date()) => date.toISOString().slice(0, 10);

/** Prochain minuit UTC, en millisecondes (effacement des compteurs). */
export function prochainMinuit(date = new Date()): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1);
}

/**
 * Réponses d'essai (développement et tests, sans clé Pl@ntNet), choisies par le nom de la première
 * photo : « inconnue… » → plante non reconnue, « quota… » → quota épuisé, « panne… » → service
 * indisponible ; sinon, trois chênes (maquette). « limite… » (limite du visiteur) est traité par serveur.ts.
 */
export function reponseEssai(nomPremierePhoto: string): { statut: number; corps?: ReponsePlantnet } {
  const nom = nomPremierePhoto.toLowerCase();
  if (nom.startsWith("inconnue")) return { statut: 404 };
  if (nom.startsWith("quota")) return { statut: 429 };
  if (nom.startsWith("panne")) return { statut: 503 };
  const chene = (latin: string, courant: string, score: number) => ({
    score,
    species: { scientificNameWithoutAuthor: latin, commonNames: [courant], family: { scientificNameWithoutAuthor: "Fagaceae" } },
  });
  return {
    statut: 200,
    corps: {
      results: [
        chene("Quercus robur", "Chêne pédonculé", 0.87),
        chene("Quercus petraea", "Chêne sessile", 0.09),
        chene("Quercus pubescens", "Chêne pubescent", 0.02),
      ],
      remainingIdentificationRequests: 420,
    },
  };
}

// ——— Photos renvoyées dans la page des résultats (QUE-40) ———
// La page montre les photos envoyées (« Ta photo ») et les garde dans le formulaire pour une
// nouvelle identification (autre partie de la plante, photo ajoutée), sans rien garder sur le
// serveur : elles font l'aller-retour dans la page, en base64.

/** Poids d'une photo renvoyée dans la page, au plus (une photo réduite pèse 100 à 400 Ko). */
export const MAX_RENVOI = 1.5 * 1024 * 1024;

/** Octets en base64 (par morceaux, pour les grandes photos). */
export function enBase64(octets: Uint8Array): string {
  let binaire = "";
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(binaire);
}

/** Base64 en octets, ou undefined si le texte n'en est pas. */
export function deBase64(texte: string): Uint8Array | undefined {
  try {
    const binaire = atob(texte.trim());
    const octets = new Uint8Array(binaire.length);
    for (let i = 0; i < binaire.length; i++) octets[i] = binaire.charCodeAt(i);
    return octets;
  } catch {
    return undefined;
  }
}

/** Seuil sous lequel la première proposition est incertaine (conseil « Pas sûr ? »). */
export const SEUIL_INCERTAIN = 0.5;
