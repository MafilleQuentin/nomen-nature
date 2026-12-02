// Espèces proches d'« Autour de moi » (lot 8, QUE-36 ; décisions du 30.11.2026) : fonctions pures,
// testées dans tests/unit/autour.test.ts ; les appels à GBIF et la lecture des listes sont dans
// serveur.ts.
//
// - La liste : une demande à GBIF (observations dans le rayon, comptées par espèce du Catalogue of
//   Life), croisée avec les listes du mois du pays (ou du monde) pour les noms, le groupe et le
//   statut ; les plus observées autour d'abord, avec leur nombre d'observations dans le rayon.
// - La carte locale : les tuiles de densité de GBIF (hexagones) qui couvrent le cercle, dessinées
//   sur notre propre fond (frontières Natural Earth, dans la projection Equal Earth du site).
// Rien de tout cela n'est gardé en cache : le lieu n'est jamais enregistré.
import type { Langue } from "../../i18n/langues.ts";
import { t } from "../../i18n/textes.ts";
import type { EspecePays } from "../carte/especes-pays.ts";
import type { CoucheTuile } from "../carte/mvt.ts";
import { projeter } from "../carte/projection.ts";
import { remplir } from "../especes/affichage.ts";
import type { Puce } from "../recherche/resultats.ts";
import { lien } from "../liens.ts";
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
 * tuile est un peu plus large que le cercle, et environ 10 hexagones sur son diamètre.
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
  const hexagones = Math.max(8, Math.min(64, Math.round(taille / ((2 * demi.lat) / 10))));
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

export interface VueLocale {
  /** Cadre dans le plan de la projection : [x, y, largeur, hauteur]. */
  vue: [number, number, number, number];
  centre: [number, number];
  /** Chemin du cercle (dans le plan). */
  cercle: string;
  /** Points des observations : position dans le plan et rayon (dans le plan). */
  points: { x: number; y: number; r: number }[];
}

/**
 * Carte locale dans la projection Equal Earth du site (comme les frontières) : un cadre carré un
 * peu plus grand que le cercle (le cercle en occupe 77 %, comme la maquette), le cercle tracé point
 * par point et les hexagones observés, plus gros quand ils comptent plus d'observations.
 */
export function vueLocale(position: Position, rayon: number, points: PointLocal[]): VueLocale {
  const contour = Array.from({ length: 72 }, (_, i) => projeter(...destination(position, rayon, i * 5)));
  const centre = projeter(position.longitude, position.latitude);
  const xs = contour.map((p) => p[0]);
  const ys = contour.map((p) => p[1]);
  const cote = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 0.77;
  const vue: [number, number, number, number] = [centre[0] - cote / 2, centre[1] - cote / 2, cote, cote];
  const arrondi = (n: number) => Math.round(n * 1e5) / 1e5;
  const cercle = `M${contour.map((p) => `${arrondi(p[0])} ${arrondi(p[1])}`).join("L")}Z`;
  const unite = cote / 600; // un pixel d'une carte de 600 px (maquette)
  return {
    vue: vue.map(arrondi) as [number, number, number, number],
    centre: [arrondi(centre[0]), arrondi(centre[1])],
    cercle,
    points: points.map((p) => {
      const [x, y] = projeter(p.longitude, p.latitude);
      return { x: arrondi(x), y: arrondi(y), r: arrondi(unite * (2.5 + Math.min(3, Math.log10(Math.max(1, p.total)) * 0.6))) };
    }),
  };
}
