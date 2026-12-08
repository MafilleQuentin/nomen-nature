// Photos des fiches espèces (lot 4, QUE-24), décidées le 24.11.2026 (journal des décisions) :
// - Wikimedia Commons d'abord (photo de Wikidata), en vignettes WebP aux tailles standard de
//   Wikimedia ; sinon iNaturalist (photo d'une observation), en JPEG, seulement sous licence
//   libre (CC0, CC BY, CC BY-SA, CC BY-NC, CC BY-NC-SA ; ni « tous droits réservés » ni « ND »,
//   car la fiche recadre la photo) ;
// - galerie (QUE-48, 07.12.2026) : jusqu'à 6 photos, la photo principale puis des photos
//   d'observations d'iNaturalist publiées par GBIF (v1.2.2 : l'API d'iNaturalist refuse les
//   serveurs de Cloudflare), une par auteur, avec les mêmes règles de licence ; sans animal mort
//   ni simple trace (empreinte, os…), les animaux notés vivants d'abord (08.12.2026) ;
// - les images passent par notre serveur (/photos/…) : le navigateur du visiteur ne contacte ni
//   Wikimedia ni iNaturalist ;
// - auteur, licence et lien vers la page d'origine sont affichés avec chaque photo.
//
// Fonctions pures (adresses, licences, textes), testées dans tests/unit/photos.test.ts.
import { createHash } from "node:crypto";

/** Largeurs des vignettes Commons (tailles standard de Wikimedia, les seules toujours servies). */
export const LARGEURS_COMMONS = [330, 500, 960] as const;
/**
 * Petites vignettes Commons des listes d'espèces (QUE-47) : 120 px (ligne sur téléphone, 56 px
 * affichés) et 250 px (aperçu de 240 px). Tailles standard de Wikimedia, vérifiées le 07.12.2026.
 */
export const LARGEURS_LISTES = [120, 250] as const;
/**
 * Tailles des photos iNaturalist et leur largeur maximale. square (75 × 75, environ 10 Ko) :
 * vignettes de la galerie (QUE-48) ; small (240 px) pèse 4 à 5 fois plus et dépassait le budget de
 * poids de la fiche (300 Ko).
 */
export const TAILLES_INATURALIST = { square: 75, medium: 500, large: 1024 } as const;
export type TailleInaturalist = keyof typeof TAILLES_INATURALIST;

/** Largeur affichée de la photo d'une carte espèce, pour choisir la bonne taille dans son srcset. */
export const TAILLES_PHOTO_CARTE = "(min-width: 900px) 302px, 80vw";

export interface Photo {
  source: "commons" | "inaturalist";
  /** Adresse de la photo chez nous, dans sa taille moyenne. */
  src: string;
  /** Les différentes tailles, pour l'attribut srcset. */
  srcset: string;
  /** Tailles réservées aux grands écrans (ordinateur), si la source en a une trop lourde pour un téléphone. */
  srcsetOrdinateur?: string;
  /** Tailles pour une carte d'espèce (302 px au plus). */
  srcsetCarte: string;
  /** Petite image pour la rangée de vignettes de la galerie (64 px affichés, QUE-48). */
  vignette: string;
  /** Image d'aperçu des partages (JPEG ou PNG : les réseaux ne lisent pas tous le WebP). */
  apercu: string;
  largeur: number;
  hauteur: number;
  auteur: string;
  licence: string;
  lienLicence: string;
  /** Page de la photo chez sa source (crédit complet). */
  page: string;
}

/** Nom de fichier Commons tel qu'il apparaît dans les adresses (espaces → tirets bas). */
export function nomCommons(fichier: string): string {
  return fichier.trim().replace(/ /g, "_");
}

/**
 * Vignette d'un fichier Commons chez Wikimedia (chemin calculé par l'empreinte MD5 du nom) : en
 * WebP, ou dans le format de l'original (JPEG, PNG) pour les images d'aperçu.
 */
export function vignetteCommons(fichier: string, largeur: number, format: "webp" | "original" = "webp"): string {
  const nom = nomCommons(fichier);
  const md5 = createHash("md5").update(nom).digest("hex");
  const encode = encodeURIComponent(nom);
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${md5[0]}/${md5.slice(0, 2)}/${encode}/${largeur}px-${encode}${format === "webp" ? ".webp" : ""}`;
}

/** Image d'aperçu d'une photo Commons, en JPEG ou PNG, si l'original est dans l'un de ces formats. */
export function apercuCommons(fichier: string, largeurOriginale: number): string {
  if (!/\.(jpe?g|png)$/i.test(fichier)) return "";
  const largeur = largeurOriginale >= 960 ? 960 : 500;
  return `${relaisCommons(fichier, largeur)}?format=original`;
}

/** Adresse de la photo Commons chez nous : /photos/commons/500/Paprastasis_azuolas.JPG */
export function relaisCommons(fichier: string, largeur: number): string {
  return `/photos/commons/${largeur}/${encodeURIComponent(nomCommons(fichier))}`;
}

/** Adresse de la photo iNaturalist chez nous : /photos/inaturalist/211669479/medium.jpeg */
export function relaisInaturalist(id: number, taille: TailleInaturalist, extension: string): string {
  return `/photos/inaturalist/${id}/${taille}.${extension}`;
}

/** Photo iNaturalist chez iNaturalist (seau public « inaturalist-open-data », photos sous licence libre). */
export function sourceInaturalist(id: number, taille: TailleInaturalist, extension: string): string {
  return `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/${taille}.${extension}`;
}

/** Extensions d'image acceptées par le relais. */
export const EXTENSIONS = new Set(["jpg", "jpeg", "png"]);

/** Une largeur de vignette Commons acceptée par le relais. */
export function estLargeurCommons(n: number): n is (typeof LARGEURS_COMMONS)[number] | (typeof LARGEURS_LISTES)[number] {
  return ([...LARGEURS_COMMONS, ...LARGEURS_LISTES] as readonly number[]).includes(n);
}

const LICENCES_INATURALIST: Record<string, { nom: string; lien: string }> = {
  cc0: { nom: "CC0", lien: "https://creativecommons.org/publicdomain/zero/1.0/" },
  "cc-by": { nom: "CC BY 4.0", lien: "https://creativecommons.org/licenses/by/4.0/" },
  "cc-by-sa": { nom: "CC BY-SA 4.0", lien: "https://creativecommons.org/licenses/by-sa/4.0/" },
  "cc-by-nc": { nom: "CC BY-NC 4.0", lien: "https://creativecommons.org/licenses/by-nc/4.0/" },
  "cc-by-nc-sa": { nom: "CC BY-NC-SA 4.0", lien: "https://creativecommons.org/licenses/by-nc-sa/4.0/" },
};

/** Licence d'une photo iNaturalist si elle est acceptée (voir plus haut), sinon undefined. */
export function licenceInaturalist(code: string | null | undefined): { nom: string; lien: string } | undefined {
  return code ? LICENCES_INATURALIST[code.toLowerCase()] : undefined;
}

/** Texte brut d'un champ HTML de Commons (auteur) : balises retirées, entités décodées, raccourci. */
export function texteBrut(html: string, max = 80): string {
  const texte = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
  return texte.length > max ? `${texte.slice(0, max - 1).trimEnd()}…` : texte;
}

/** srcset des vignettes Commons, jusqu'à la largeur de l'original (et jusqu'à `max`). */
export function srcsetCommons(fichier: string, largeurOriginale: number, max = 960): string {
  const largeurs = LARGEURS_COMMONS.filter((l, i) => i === 0 || (l <= largeurOriginale && l <= max));
  return largeurs.map((l) => `${relaisCommons(fichier, l)} ${l}w`).join(", ");
}

/** Photo d'iNaturalist telle que donnée par son API (photo par défaut ou photos du taxon). */
export interface PhotoApiInaturalist {
  id: number;
  license_code: string | null;
  attribution: string;
  attribution_name?: string | null;
  medium_url?: string;
  url?: string;
  original_dimensions?: { width: number; height: number };
}

/** Photo iNaturalist relayée par notre serveur, si sa licence est acceptée (voir plus haut), sinon undefined. */
export function photoInaturalistRelayee(photo: PhotoApiInaturalist): Photo | undefined {
  const licence = licenceInaturalist(photo.license_code);
  const extension = /\.(jpe?g|png)(?:\?|$)/i.exec(photo.medium_url ?? photo.url ?? "")?.[1]?.toLowerCase();
  if (!licence || !extension || !Number.isSafeInteger(photo.id) || photo.id <= 0) return undefined;
  const largeur = photo.original_dimensions?.width ?? TAILLES_INATURALIST.medium;
  const hauteur = photo.original_dimensions?.height ?? Math.round((largeur * 3) / 4);
  return {
    source: "inaturalist",
    src: relaisInaturalist(photo.id, "medium", extension),
    // 1024 px (~300 Ko) seulement sur ordinateur : sur téléphone, 500 px.
    srcset: `${relaisInaturalist(photo.id, "medium", extension)} ${TAILLES_INATURALIST.medium}w`,
    srcsetOrdinateur: `${relaisInaturalist(photo.id, "large", extension)} ${TAILLES_INATURALIST.large}w`,
    srcsetCarte: `${relaisInaturalist(photo.id, "medium", extension)} ${TAILLES_INATURALIST.medium}w`,
    vignette: relaisInaturalist(photo.id, "square", extension),
    apercu: relaisInaturalist(photo.id, "large", extension),
    largeur,
    hauteur,
    auteur: texteBrut(photo.attribution_name ?? "") || texteBrut(photo.attribution),
    licence: licence.nom,
    lienLicence: licence.lien,
    page: `https://www.inaturalist.org/photos/${photo.id}`,
  };
}

/** Nombre maximal de photos de la galerie d'une fiche (QUE-48). */
export const MAX_GALERIE = 6;

/**
 * Photos de la galerie d'une fiche (QUE-48) : la photo principale d'abord, puis les autres, sans
 * doublon (même page d'origine), 6 au plus. Moins de deux photos : pas de galerie (liste vide).
 */
export function galerie(principale: Photo | undefined, autres: Photo[]): Photo[] {
  const vues = new Set<string>();
  const photos: Photo[] = [];
  for (const photo of [principale, ...autres]) {
    if (!photo || vues.has(photo.page)) continue;
    vues.add(photo.page);
    photos.push(photo);
    if (photos.length === MAX_GALERIE) break;
  }
  return photos.length > 1 ? photos : [];
}

/** Photo d'une observation iNaturalist telle que GBIF la publie (champ « media » d'une occurrence). */
export interface MediaGbif {
  type?: string | undefined;
  identifier?: string | undefined;
  license?: string | undefined;
  creator?: string | undefined;
  rightsHolder?: string | undefined;
}

/** Code de licence à la façon d'iNaturalist (cc0, cc-by, cc-by-nc…) d'une adresse Creative Commons. */
export function codeLicence(adresse: string | undefined): string | undefined {
  if (!adresse) return undefined;
  if (/creativecommons\.org\/publicdomain\/zero\//.test(adresse)) return "cc0";
  const morceaux = /creativecommons\.org\/licenses\/([a-z-]+)\//.exec(adresse);
  return morceaux ? `cc-${morceaux[1]}` : undefined;
}

/**
 * Photo iNaturalist d'une observation publiée par GBIF, relayée par notre serveur, si c'est une
 * image du seau public d'iNaturalist sous licence acceptée (mêmes règles qu'iNaturalist).
 */
export function photoGbifRelayee(media: MediaGbif): Photo | undefined {
  const morceaux = /^https:\/\/inaturalist-open-data\.s3\.amazonaws\.com\/photos\/(\d+)\/original\.(jpe?g|png)$/i.exec(media.identifier ?? "");
  if (media.type !== "StillImage" || !morceaux) return undefined;
  return photoInaturalistRelayee({
    id: Number(morceaux[1]),
    license_code: codeLicence(media.license) ?? null,
    attribution: media.rightsHolder ?? "",
    attribution_name: media.creator ?? null,
    url: media.identifier ?? "",
  });
}

/** Observation d'iNaturalist telle que GBIF la publie (seulement les champs utiles aux photos). */
export interface ObservationGbif {
  media?: MediaGbif[];
  /** Annotation « vivant ou mort » d'iNaturalist : alive, dead, ou absente. */
  vitality?: string | undefined;
  /** Texte JSON ; son champ evidenceOfPresence dit ce que montre l'observation (organism, track, bone…). */
  dynamicProperties?: string | undefined;
}

/**
 * Photos d'iNaturalist retirées à la main (numéro de la photo, celui de son adresse
 * inaturalist.org/photos/…) : un animal mort que personne n'a noté comme tel, par exemple.
 * Toute l'observation de la photo est écartée.
 */
export const PHOTOS_EXCLUES: ReadonlySet<number> = new Set<number>([]);

/** Ce que montre une observation (« indices de présence ») : organism, track, bone… ; vide si non dit. */
export function indicesDePresence(dynamicProperties: string | undefined): string[] {
  if (!dynamicProperties) return [];
  try {
    const indice: unknown = (JSON.parse(dynamicProperties) as { evidenceOfPresence?: unknown }).evidenceOfPresence;
    const indices = Array.isArray(indice) ? indice : [indice];
    return indices.filter((i): i is string => typeof i === "string").map((i) => i.toLowerCase());
  } catch {
    return [];
  }
}

/**
 * Une observation peut-elle illustrer la fiche (08.12.2026) ? Non si l'animal est noté mort (photo
 * choquante pour des enfants) ou si elle ne montre qu'une trace (empreinte, os, crottes, nid…).
 */
export function observationMontrable(observation: ObservationGbif): boolean {
  if (observation.vitality?.toLowerCase() === "dead") return false;
  return indicesDePresence(observation.dynamicProperties).every((indice) => indice === "organism");
}

/**
 * Réponse de GBIF réduite à ce qui sert : les observations montrables et les champs utiles de leurs
 * photos. Le cache garde ainsi environ 55 Ko au lieu de 800 Ko pour 100 observations, et la fiche
 * n'analyse plus la réponse entière à chaque affichage.
 */
export function observationsUtiles(observations: ObservationGbif[]): ObservationGbif[] {
  return observations.filter(observationMontrable).map((o) => ({
    vitality: o.vitality,
    dynamicProperties: o.dynamicProperties,
    media: (o.media ?? []).map(({ type, identifier, license, creator, rightsHolder }) => ({ type, identifier, license, creator, rightsHolder })),
  }));
}

/** Numéros des photos iNaturalist d'une observation. */
function numerosDesPhotos(observation: ObservationGbif): number[] {
  return (observation.media ?? []).flatMap((m) => {
    const numero = /\/photos\/(\d+)\//.exec(m.identifier ?? "")?.[1];
    return numero ? [Number(numero)] : [];
  });
}

/**
 * Photos de la galerie tirées des observations publiées par GBIF (v1.2.2) : la première photo
 * acceptée de chaque observation montrable (voir observationMontrable, sauf PHOTOS_EXCLUES), un
 * seul auteur une fois, `max` au plus. Les observations notées « vivant » passent d'abord, dans
 * l'ordre de GBIF, puis celles sans annotation.
 */
export function photosDesObservations(observations: ObservationGbif[], max = MAX_GALERIE): Photo[] {
  const vivantes = (o: ObservationGbif) => (o.vitality?.toLowerCase() === "alive" ? 0 : 1);
  const choisies = observations
    .filter((o) => observationMontrable(o) && !numerosDesPhotos(o).some((n) => PHOTOS_EXCLUES.has(n)))
    .sort((a, b) => vivantes(a) - vivantes(b));
  const auteurs = new Set<string>();
  const photos: Photo[] = [];
  for (const observation of choisies) {
    const photo = (observation.media ?? []).map(photoGbifRelayee).find((p) => p !== undefined);
    if (!photo || auteurs.has(photo.auteur)) continue;
    auteurs.add(photo.auteur);
    photos.push(photo);
    if (photos.length === max) break;
  }
  return photos;
}
