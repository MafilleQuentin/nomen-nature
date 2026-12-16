// Espèces proches d'« Autour de moi » (lot 8, QUE-36 ; décisions du 30.11.2026) : fonctions pures,
// testées dans tests/unit/autour.test.ts ; les appels à GBIF et la lecture des listes sont dans
// serveur.ts.
//
// - La liste : une demande à GBIF (observations dans le rayon, comptées par espèce du Catalogue of
//   Life), croisée avec les listes du mois du pays (ou du monde) pour les noms, le groupe et le
//   statut ; les plus observées autour d'abord, avec leur nombre d'observations dans le rayon.
// - La carte locale (QUE-53) : un fond OpenStreetMap en Web Mercator (fond.ts), les endroits où l'on
//   a observé (tuiles de densité de GBIF, en petits hexagones dessinés comme des points) et, pour les
//   espèces menacées (VU, EN, CR), une zone floue à 1 km près au lieu de la position.
// Rien de tout cela n'est gardé en cache : le lieu n'est jamais enregistré.
import type { Langue } from "../../i18n/langues.ts";
import { t } from "../../i18n/textes.ts";
import type { EspecePays } from "../carte/especes-pays.ts";
import type { CoucheTuile } from "../carte/mvt.ts";
import { remplir } from "../especes/affichage.ts";
import type { Puce } from "../recherche/resultats.ts";
import { lien } from "../liens.ts";
import { mercator, PART_DU_CERCLE, tuilesDuFond, unitesParKm, zoomDuFond, type TuileFond } from "./fond.ts";
import { parametresPosition, type Position } from "./position.ts";
import { distanceKm } from "./villes.ts";

export const LISTE_COL_XR = "7ddf754f-d193-4cc9-b351-99906754a03b"; // Catalogue of Life XR sur GBIF

/** Rayons proposés, en kilomètres : 5 par défaut, élargi à 25 puis 100 s'il n'y a rien (décision du 17.11.2026). */
export const RAYONS = [5, 25, 100] as const;
export type Rayon = (typeof RAYONS)[number];

/** Espèces demandées à GBIF (les plus observées dans le rayon) ; au-delà, on écrit « plus de 1 000 ». */
export const MAX_ESPECES_GBIF = 1000;

/** Lignes montrées d'abord, puis par paquets (« Afficher plus »), au plus 96. */
export const PREMIERES = 12;
export const PAS = 24;
export const MAX_LIGNES = PREMIERES + 3 * PAS;

/** Observations retenues : vues dans la nature (pas de spécimens de musée, de fossiles ni d'êtres vivants en captivité). */
const NATURES = ["HUMAN_OBSERVATION", "OBSERVATION", "MACHINE_OBSERVATION"];

export interface ChoixAutour {
  /** Rayon choisi dans l'adresse ; sans rayon, 5 km élargi s'il n'y a rien. */
  rayon: Rayon | undefined;
  /** Groupe choisi (« oiseaux »), ou vide pour tous. */
  groupe: string;
  nombre: number;
}

const groupesDe = (langue: Langue) => t(langue).groupes as Record<string, string>;

/** Choix lus dans l'adresse (?rayon=25&groupe=oiseaux&n=36) ; une valeur inconnue est ignorée. */
export function lireChoixAutour(parametres: URLSearchParams): ChoixAutour {
  const rayon = Number(parametres.get("rayon"));
  const groupe = parametres.get("groupe") ?? "";
  const n = Number.parseInt(parametres.get("n") ?? "", 10);
  const paliers = Number.isFinite(n) ? Math.round((n - PREMIERES) / PAS) : 0;
  return {
    rayon: (RAYONS as readonly number[]).includes(rayon) ? (rayon as Rayon) : undefined,
    groupe: Object.hasOwn(groupesDe("fr"), groupe) ? groupe : "",
    nombre: Math.min(MAX_LIGNES, PREMIERES + Math.max(0, paliers) * PAS),
  };
}

/** Adresse de la page du lieu avec ces choix (les choix par défaut sont omis). */
export function adresseChoixAutour(position: Position, langue: Langue, choix: Partial<ChoixAutour>): string {
  const parametres = new URLSearchParams();
  if (choix.rayon) parametres.set("rayon", String(choix.rayon));
  if (choix.groupe) parametres.set("groupe", choix.groupe);
  if (choix.nombre && choix.nombre > PREMIERES) parametres.set("n", String(choix.nombre));
  const texte = parametres.toString();
  return `${lien("autourDeMoi", langue)}${parametresPosition(position)}${texte ? `&${texte}` : ""}`;
}

/** Demande à GBIF : les observations dans le rayon, comptées par espèce du Catalogue of Life. */
export function adresseRecherche(position: Position, rayon: Rayon): string {
  const parametres = new URLSearchParams({
    checklistKey: LISTE_COL_XR,
    geoDistance: `${position.latitude},${position.longitude},${rayon}km`,
    hasCoordinate: "true",
    hasGeospatialIssue: "false",
    occurrenceStatus: "PRESENT",
    facet: "speciesKey",
    facetLimit: String(MAX_ESPECES_GBIF),
    facetMincount: "1",
    limit: "0",
  });
  for (const nature of NATURES) parametres.append("basisOfRecord", nature);
  return `https://api.gbif.org/v1/occurrence/search?${parametres}`;
}

/** Réponse de GBIF (seulement ce qui sert). */
export interface ReponseRecherche {
  count?: number;
  facets?: { field: string; counts: { name: string; count: number }[] }[];
}

export interface EspeceAutour extends EspecePays {
  /** Observations dans le rayon. */
  autour: number;
}

/** Espèces observées dans le rayon et connues de nos listes, les plus observées autour d'abord. */
export function especesAutour(reponse: ReponseRecherche, connues: EspecePays[]): EspeceAutour[] {
  const parId = new Map(connues.map((e) => [e.id, e]));
  const comptes = reponse.facets?.find((f) => f.field === "SPECIES_KEY")?.counts ?? [];
  return comptes.flatMap(({ name, count }) => {
    const espece = parId.get(name);
    return espece ? [{ ...espece, autour: count }] : [];
  });
}

/** Nombre d'espèces observées dans le rayon (GBIF n'en donne que 1 000) : exact, ou « plus de ». */
export function nombreEspeces(reponse: ReponseRecherche): { nombre: number; auMoins: boolean } {
  const comptes = reponse.facets?.find((f) => f.field === "SPECIES_KEY")?.counts.length ?? 0;
  return { nombre: comptes, auMoins: comptes >= MAX_ESPECES_GBIF };
}

/** Puces du rayon : 5, 25 et 100 km ; le groupe est gardé. */
export function pucesRayon(position: Position, langue: Langue, rayon: Rayon, groupe: string): Puce[] {
  return RAYONS.map((r) => ({ libelle: `${r} km`, lien: adresseChoixAutour(position, langue, { rayon: r, groupe }), actif: r === rayon }));
}

/** Puces des groupes : « Tous », puis les groupes présents autour, dans l'ordre habituel du site. */
export function pucesGroupesAutour(especes: EspeceAutour[], position: Position, langue: Langue, rayon: Rayon, groupe: string): Puce[] {
  const presents = new Set(especes.map((e) => e.groupe));
  const tous: Puce = { libelle: t(langue).autour.tous, lien: adresseChoixAutour(position, langue, { rayon }), actif: !groupe };
  return [
    tous,
    ...Object.entries(groupesDe(langue))
      .filter(([cle]) => presents.has(cle))
      .map(([cle, libelle]) => ({ libelle, lien: adresseChoixAutour(position, langue, { rayon, groupe: cle }), actif: cle === groupe })),
  ];
}

/** « Oiseaux · 42 observations » (ligne espèce de la maquette, avec le nombre d'observations à la place de la distance). */
export function informationEspece(espece: EspeceAutour, langue: Langue): string {
  const textes = t(langue).autour;
  const groupe = groupesDe(langue)[espece.groupe] ?? "";
  const observations = remplir(espece.autour > 1 ? textes.observations : textes.observation, {
    n: espece.autour.toLocaleString(langue === "fr" ? "fr-FR" : "en-US"),
  });
  return [groupe, observations].filter(Boolean).join(" · ");
}

// ——— Carte locale ———

/** Hexagones de densité sur le diamètre du cercle. */
const HEXAGONES_PAR_DIAMETRE = 16;

/** Une tuile de densité de GBIF (projection EPSG:4326 : 2 tuiles de large au niveau 0). */
export interface TuileLocale {
  z: number;
  x: number;
  y: number;
}

/** Demi-largeur du cercle en degrés de latitude et de longitude. */
function demiLargeur(position: Position, rayon: number): { lat: number; lon: number } {
  const lat = rayon / 111.2;
  return { lat, lon: lat / Math.max(0.05, Math.cos((position.latitude * Math.PI) / 180)) };
}

/**
 * Tuiles qui couvrent le cercle (de 1 à 4) et nombre d'hexagones par tuile : le niveau où une
 * tuile est un peu plus large que le cercle, et environ 16 hexagones sur son diamètre (environ
 * 600 m à 5 km de rayon : un point de la carte ne montre pas l'endroit exact d'une observation).
 */
export function tuilesDuCercle(position: Position, rayon: number): { tuiles: TuileLocale[]; hexagones: number } {
  const demi = demiLargeur(position, rayon);
  const z = Math.max(0, Math.min(14, Math.floor(Math.log2(180 / (2.2 * Math.max(demi.lat, demi.lon))))));
  const taille = 180 / 2 ** z;
  const colonnes = 2 ** (z + 1);
  const xs = new Set(
    [position.longitude - demi.lon, position.longitude + demi.lon].map((lon) => ((Math.floor((lon + 180) / taille) % colonnes) + colonnes) % colonnes),
  );
  const ys = new Set(
    [position.latitude + demi.lat, position.latitude - demi.lat].map((lat) => Math.min(2 ** z - 1, Math.max(0, Math.floor((90 - lat) / taille)))),
  );
  const hexagones = Math.max(8, Math.min(64, Math.round(taille / ((2 * demi.lat) / HEXAGONES_PAR_DIAMETRE))));
  return { tuiles: [...xs].flatMap((x) => [...ys].map((y) => ({ z, x, y }))), hexagones };
}

/** Adresse d'une tuile de densité de GBIF (toutes les espèces, observations dans la nature). */
export function adresseTuileLocale(tuile: TuileLocale, hexagones: number): string {
  const parametres = new URLSearchParams({ srs: "EPSG:4326", bin: "hex", hexPerTile: String(hexagones) });
  for (const nature of NATURES) parametres.append("basisOfRecord", nature);
  return `https://api.gbif.org/v2/map/occurrence/density/${tuile.z}/${tuile.x}/${tuile.y}.mvt?${parametres}`;
}

/** Hexagone où l'on a observé : sa position et son nombre d'observations. */
export interface PointLocal {
  longitude: number;
  latitude: number;
  total: number;
}

/** Hexagones d'une tuile dont le centre est dans le cercle. */
export function pointsDuCercle(couches: CoucheTuile[], tuile: TuileLocale, position: Position, rayon: number): PointLocal[] {
  const taille = 180 / 2 ** tuile.z;
  const points: PointLocal[] = [];
  for (const couche of couches) {
    for (const objet of couche.objets) {
      if (objet.x < 0 || objet.x >= couche.etendue || objet.y < 0 || objet.y >= couche.etendue) continue;
      const longitude = -180 + taille * (tuile.x + objet.x / couche.etendue);
      const latitude = 90 - taille * (tuile.y + objet.y / couche.etendue);
      if (distanceKm(position.latitude, position.longitude, latitude, longitude) > rayon) continue;
      points.push({ longitude, latitude, total: Number(objet.proprietes["total"] ?? 1) });
    }
  }
  return points;
}

/** Point à une distance et dans une direction (en degrés depuis le nord), sur la sphère. */
function destination(position: Position, km: number, direction: number): [number, number] {
  const rad = Math.PI / 180;
  const d = km / 6371;
  const lat1 = position.latitude * rad;
  const lon1 = position.longitude * rad;
  const cap = direction * rad;
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(cap));
  const lon2 = lon1 + Math.atan2(Math.sin(cap) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2));
  return [lon2 / rad, lat2 / rad];
}

/** Statuts des espèces dont la carte floute le lieu (décision du 07.12.2026, contre le braconnage). */
export const STATUTS_FLOUTES = ["VU", "EN", "CR"];

/** Espèces menacées les plus observées autour (au plus `maximum`), dont on cherche une observation. */
export function especesFloutees(especes: EspeceAutour[], maximum = 6): EspeceAutour[] {
  return especes.filter((e) => e.uicn && STATUTS_FLOUTES.includes(e.uicn)).slice(0, maximum);
}

/** Demande à GBIF : une observation de l'espèce dans le rayon (pour placer sa zone floue). */
export function adresseObservation(espece: string, position: Position, rayon: Rayon): string {
  const parametres = new URLSearchParams({
    checklistKey: LISTE_COL_XR, // nos identifiants sont ceux du Catalogue of Life
    speciesKey: espece,
    geoDistance: `${position.latitude},${position.longitude},${rayon}km`,
    hasCoordinate: "true",
    hasGeospatialIssue: "false",
    occurrenceStatus: "PRESENT",
    limit: "1",
  });
  for (const nature of NATURES) parametres.append("basisOfRecord", nature);
  return `https://api.gbif.org/v1/occurrence/search?${parametres}`;
}

/** Position de la première observation d'une réponse de GBIF, ou rien. */
export function positionObservee(reponse: { results?: { decimalLatitude?: number; decimalLongitude?: number }[] }): Position | undefined {
  const [o] = reponse.results ?? [];
  return o && typeof o.decimalLatitude === "number" && typeof o.decimalLongitude === "number" ? { latitude: o.decimalLatitude, longitude: o.decimalLongitude } : undefined;
}

/** Position ramenée au centre de sa case d'environ 1 km de côté : la carte ne montre jamais mieux. */
export function flouter(p: Position): Position {
  const pas = 1 / 111.2;
  const latitude = (Math.floor(p.latitude / pas) + 0.5) * pas;
  const pasLon = pas / Math.max(0.05, Math.cos((latitude * Math.PI) / 180));
  const longitude = (Math.floor(p.longitude / pasLon) + 0.5) * pasLon;
  return { latitude: Math.round(latitude * 1e4) / 1e4, longitude: Math.round(longitude * 1e4) / 1e4 };
}

/** Zone floue d'une espèce menacée, à placer sur la carte. */
export interface ZoneFloue {
  nom: string;
  position: Position;
}

export interface VueLocale {
  /** Niveau de zoom du fond et cadre carré en coordonnées « monde » Web Mercator : [x, y, côté, côté]. */
  z: number;
  vue: [number, number, number, number];
  /** Tuiles du fond qui couvrent le cadre. */
  tuiles: TuileFond[];
  centre: [number, number];
  /** Chemin du cercle, et du cadre moins le cercle (assombri). */
  cercle: string;
  dehors: string;
  /** Points des observations : position et rayon (de 4 à 13 px de diamètre sur une carte de 600 px). */
  points: { x: number; y: number; r: number }[];
  /** Zones floues des espèces menacées : centre et rayon dans le plan, nom et position du libellé (en %). */
  zones: { x: number; y: number; r: number; nom: string; gauche: number; haut: number }[];
}

/**
 * Diamètres des points (px d'une carte de 600 px), du moins au plus observé (maquette « Autour de
 * moi — variante : points selon le nombre d'observations », décision du 16.12.2026).
 */
export const DIAMETRES_POINTS = [4, 6, 9, 13] as const;

/** Parts des cases sous chaque seuil : le quart le moins observé, la moitié, 85 %. */
const PARTS_DES_POINTS = [0.25, 0.5, 0.85];

/**
 * Classe de taille de chaque case (0 à 3, indice dans DIAMETRES_POINTS), selon son nombre
 * d'observations comparé aux autres cases de la même carte : les nombres vont de quelques-unes à
 * plus d'un million selon le lieu et le rayon, des seuils fixes ne marcheraient pas partout. Si
 * toutes les cases ont le même nombre, elles gardent la taille moyenne (9 px).
 */
export function classesDesPoints(totaux: number[]): number[] {
  const tries = [...totaux].sort((a, b) => a - b);
  if (tries.length === 0 || tries[0] === tries[tries.length - 1]) return totaux.map(() => 2);
  const seuils = PARTS_DES_POINTS.map((part) => tries[Math.floor(part * tries.length)] ?? 0);
  return totaux.map((total) => seuils.filter((seuil) => total >= seuil).length);
}

/** Zones floues affichées au plus (la maquette en montre une : plus, la carte serait illisible). */
export const MAX_ZONES = 3;

/**
 * Zones floues sur la carte : centrées sur la case de 1 km de l'observation (jamais la position
 * exacte), d'au moins 9 px de rayon, sans qu'elles se recouvrent ni que leurs noms se chevauchent.
 */
function zonesSurCarte(
  zones: ZoneFloue[],
  z: number,
  projeter: (longitude: number, latitude: number) => [number, number],
  unite: number,
  [x0, y0, cote]: [number, number, number],
): VueLocale["zones"] {
  const arrondi = (n: number) => Math.round(n * 100) / 100;
  const pourcent = (v: number, debut: number) => Math.round(((v - debut) / cote) * 1000) / 10;
  const gardees: VueLocale["zones"] = [];
  const lieu = { x: 288, y: 288, l: 24, h: 24 }; // le point « Toi », au centre
  for (const { nom, position: observee } of zones) {
    const p = flouter(observee);
    const [x, y] = projeter(p.longitude, p.latitude);
    const r = Math.max(unitesParKm(p.latitude, z), 9 * unite);
    const dedans = x > x0 && x < x0 + cote && y > y0 && y < y0 + cote;
    if (!dedans || gardees.some((g) => Math.hypot(g.x - x, g.y - y) < g.r + r)) continue;
    // Nom sous la zone, sinon au-dessus, sans couvrir le lieu choisi ni le nom d'une autre zone.
    const etiquette = [y + r + 8 * unite, y - r - 24 * unite]
      .map((haut) => etiquetteZone(nom, pourcent(x, x0), pourcent(haut, y0)))
      .find((e) => e.x >= 4 && e.x + e.l <= 596 && e.y >= 4 && e.y + e.h <= 556 && !chevauche(e, lieu) && !gardees.some((g) => chevauche(etiquetteZone(g.nom, g.gauche, g.haut), e)));
    if (!etiquette) continue;
    gardees.push({ x: arrondi(x), y: arrondi(y), r: arrondi(r), nom, gauche: etiquette.gauche, haut: etiquette.haut });
    if (gardees.length >= MAX_ZONES) break;
  }
  return gardees;
}

/** Cadre du nom d'une zone, en pixels d'une carte de 600 px (IBM Plex Mono 11 px, centré sous la zone). */
export function etiquetteZone(nom: string, gauche: number, haut: number): { x: number; y: number; l: number; h: number; gauche: number; haut: number } {
  const l = (nom.length + 15) * 6.7 + 8; // « · lieu flouté » compris
  return { x: gauche * 6 - l / 2, y: haut * 6, l, h: 16, gauche, haut };
}

function chevauche(a: { x: number; y: number; l: number; h: number }, b: { x: number; y: number; l: number; h: number }): boolean {
  return a.x < b.x + b.l && a.x + a.l > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Carte locale en Web Mercator (la projection des tuiles du fond) : un cadre carré un peu plus
 * grand que le cercle (le cercle en occupe 77 %, comme la maquette), le cercle tracé point par
 * point, les hexagones observés en points et les zones floues (1 km de rayon, au moins 9 px).
 */
export function vueLocale(position: Position, rayon: number, points: PointLocal[], zones: ZoneFloue[] = []): VueLocale {
  const z = zoomDuFond(position.latitude, rayon);
  const projeter = (longitude: number, latitude: number) => mercator(longitude, latitude, z);
  const contour = Array.from({ length: 72 }, (_, i) => projeter(...destination(position, rayon, i * 5)));
  const centre = projeter(position.longitude, position.latitude);
  const xs = contour.map((p) => p[0]);
  const ys = contour.map((p) => p[1]);
  const cote = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / PART_DU_CERCLE;
  const arrondi = (n: number) => Math.round(n * 100) / 100;
  const vue = [centre[0] - cote / 2, centre[1] - cote / 2, cote, cote].map(arrondi) as [number, number, number, number];
  const cercle = `M${contour.map((p) => `${arrondi(p[0])} ${arrondi(p[1])}`).join("L")}Z`;
  const [x0, y0] = vue;
  const unite = cote / 600; // un pixel d'une carte de 600 px (maquette)
  const classes = classesDesPoints(points.map((p) => p.total));
  return {
    z,
    vue,
    tuiles: tuilesDuFond(vue, z),
    centre: [arrondi(centre[0]), arrondi(centre[1])],
    cercle,
    dehors: `M${x0} ${y0}h${arrondi(cote)}v${arrondi(cote)}h${-arrondi(cote)}Z${cercle}`,
    points: points.map((p, i) => {
      const [x, y] = projeter(p.longitude, p.latitude);
      return { x: arrondi(x), y: arrondi(y), r: arrondi(((DIAMETRES_POINTS[classes[i] ?? 2] ?? 9) / 2) * unite) };
    }),
    zones: zonesSurCarte(zones, z, projeter, unite, [x0, y0, cote]),
  };
}
