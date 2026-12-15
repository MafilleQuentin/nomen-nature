// Fond OpenStreetMap de la carte d'« Autour de moi » (QUE-53 ; décision du 07.12.2026, accord
// écrit d'OpenFreeMap du 14.12.2026) : fonctions pures, testées dans tests/unit/fond.test.ts ; la
// lecture des tuiles et leur cache sont dans fond-serveur.ts.
//
// - Les tuiles vectorielles d'OpenFreeMap (schéma OpenMapTiles, Web Mercator) sont lues par notre
//   serveur : le navigateur ne contacte aucun service de cartes et la page reste sans JavaScript.
// - Chaque tuile devient une petite image SVG servie par notre serveur (/fond/z/x/y.svg) : un
//   tracé par style (eau, forêts, rivières, routes, chemins), simplifié et arrondi au pixel. Une
//   requête par tuile, gardée en cache : le dessin d'une carte entière dans la page dépasserait le
//   temps de calcul permis par requête chez Cloudflare. L'image ne dépend que de la tuile.
// - Les noms des lieux (villes, quartiers, lacs, rivières) sont posés par la page, en HTML, pour
//   rester lisibles sur téléphone et ne pas se chevaucher d'une tuile à l'autre.
// - La carte est un carré en Web Mercator un peu plus grand que le cercle du rayon (le cercle en
//   occupe 77 %, comme la maquette), au niveau où 2 à 3 tuiles en font la largeur.
import type { CoucheGeometrie, FiltreObjet } from "../carte/mvt.ts";

/** Largeur d'une tuile dans nos coordonnées « monde » (256 × 2^z unités pour le monde au niveau z). */
export const TAILLE_TUILE = 256;
/** Niveaux servis : ceux dont les rayons de 5 à 100 km ont besoin (OpenFreeMap va jusqu'à 14). */
export const ZOOM_MIN = 4;
export const ZOOM_MAX = 14;
/** Circonférence de la Terre à l'équateur, en kilomètres. */
const TOUR_KM = 40075.017;
/** Part du carré de la carte occupée par le cercle du rayon (maquette : 460 px sur 600). */
export const PART_DU_CERCLE = 0.77;

/** Couches lues pour dessiner une tuile, et pour en tirer les noms de lieux. */
export const COUCHES_TRAITS: ReadonlySet<string> = new Set(["water", "waterway", "landcover", "landuse", "transportation"]);
export const COUCHES_LIEUX: ReadonlySet<string> = new Set(["place", "water_name", "waterway"]);
/** Propriétés lues (les autres, dont les noms en dizaines de langues, ne sont pas décodées). */
export const CHAMPS_TRAITS: ReadonlySet<string> = new Set(["class", "brunnel"]);
export const CHAMPS_LIEUX: ReadonlySet<string> = new Set(["class", "name", "name:fr", "name:en", "rank"]);

/** Styles des tracés, du dessous vers le dessus. */
export const TRAITS = ["foret", "eau", "ruisseau", "riviere", "chemin", "rue", "axe", "autoroute"] as const;
export type Trait = (typeof TRAITS)[number];

/**
 * Apparence de chaque style au niveau z (maquette « Fond de carte OpenStreetMap », variables
 * `color/map/*`) : une image ne lit pas les variables CSS de la page, d'où les couleurs écrites ici.
 * Épaisseurs en pixels d'écran (`non-scaling-stroke`), plus fines quand la carte couvre une grande zone.
 */
function apparence(style: Trait, z: number): string {
  const f = z >= 11 ? 1 : 0.6;
  const trait = (couleur: string, largeur: number, reste = "") => `fill="none" stroke="${couleur}" stroke-width="${Math.round(largeur * f * 10) / 10}"${reste}`;
  switch (style) {
    case "foret":
      return 'fill="#1a4434"';
    case "eau":
      return 'fill="#0a2129" stroke="#c9dcc9" stroke-opacity="0.15" stroke-width="1"';
    case "ruisseau":
      return trait("#0a2129", 1.5);
    case "riviere":
      return trait("#0a2129", 6);
    case "chemin":
      return trait("#b9c7bc", 1, ' stroke-opacity="0.5" stroke-dasharray="3 3"');
    case "rue":
      return trait("#2f5c4a", 1.1);
    case "axe":
      return trait("#4f8a6b", 2);
    case "autoroute":
      return trait("#4f8a6b", 3.4);
  }
}

/** Lieu nommé d'une tuile (ville, quartier, lac, rivière), en coordonnées de tuile (0 à 256). */
export interface LieuTuile {
  x: number;
  y: number;
  /** city, town, suburb, village, lake, river… */
  classe: string;
  /** Rang d'OpenMapTiles (plus petit = plus important), ou longueur visible pour un lac ou une rivière. */
  rang: number;
  /** Nom local, puis en français et en anglais s'ils sont différents. */
  nom: string;
  fr?: string;
  en?: string;
}

const VILLES = ["city", "town", "suburb", "village"];
const EAUX = ["lake", "river", "reservoir", "bay", "lagoon"];

/**
 * Style d'un objet d'une tuile au niveau z, ou rien s'il n'est pas dessiné : moins de détails quand
 * la carte couvre une plus grande zone (25 et 100 km), pour garder des tuiles légères.
 */
function trait(couche: string, p: Record<string, string | number | boolean>, type: number, z: number): Trait | undefined {
  const classe = String(p["class"] ?? "");
  if (couche === "water") return type === 3 && classe !== "swimming_pool" ? "eau" : undefined;
  if ((couche === "landcover" && classe === "wood") || (couche === "landuse" && classe === "park")) return type === 3 && z >= 9 ? "foret" : undefined;
  if (type !== 2 || p["brunnel"] === "tunnel") return undefined;
  if (couche === "waterway") {
    if (classe === "river" || classe === "canal") return "riviere";
    return classe === "stream" && z >= 11 ? "ruisseau" : undefined;
  }
  if (couche === "transportation") {
    if (classe === "motorway" || classe === "trunk") return "autoroute";
    if (classe === "primary" || classe === "secondary") return "axe";
    if (classe === "tertiary" || classe === "minor") return z >= 11 ? "rue" : undefined;
    if (classe === "path" || classe === "track") return z >= 12 ? "chemin" : undefined;
  }
  return undefined;
}

/** Objets à dessiner au niveau z (les autres sont sautés sans décoder leur géométrie). */
export function filtreTraits(z: number): FiltreObjet {
  return (couche, p, type) => trait(couche, p, type, z) !== undefined;
}

/** Objets nommés : villes et quartiers (points), lacs, et rivières quand la carte est assez détaillée. */
export function filtreLieux(z: number): FiltreObjet {
  return (couche, p, type) => {
    const classe = String(p["class"] ?? "");
    if (!String(p["name"] ?? "").trim()) return false;
    if (couche === "place") return type === 1 && VILLES.includes(classe);
    if (couche === "water_name") return EAUX.includes(classe);
    return couche === "waterway" && type === 2 && classe === "river" && z >= 10;
  };
}

/** Distance d'un point à un segment (au carré). */
function distance2(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
  const x = ax + t * dx - px;
  const y = ay + t * dy - py;
  return x * x + y * y;
}

/** Simplification de Douglas-Peucker d'une ligne [x0, y0, x1, y1…], avec une tolérance en unités de la ligne. */
export function simplifier(points: number[], tolerance: number): number[] {
  const n = points.length / 2;
  if (n <= 2) return points;
  const garder = new Uint8Array(n);
  garder[0] = 1;
  garder[n - 1] = 1;
  const pile: [number, number][] = [[0, n - 1]];
  const t2 = tolerance * tolerance;
  while (pile.length) {
    const [a, b] = pile.pop()!;
    let max = -1;
    let indice = -1;
    for (let i = a + 1; i < b; i++) {
      const d = distance2(points[2 * i]!, points[2 * i + 1]!, points[2 * a]!, points[2 * a + 1]!, points[2 * b]!, points[2 * b + 1]!);
      if (d > max) {
        max = d;
        indice = i;
      }
    }
    if (max > t2) {
      garder[indice] = 1;
      pile.push([a, indice], [indice, b]);
    }
  }
  const resultat: number[] = [];
  for (let i = 0; i < n; i++) if (garder[i]) resultat.push(points[2 * i]!, points[2 * i + 1]!);
  return resultat;
}

/**
 * Tracé SVG relatif d'une partie, simplifié et arrondi à l'unité de tuile (« M12 40l3-2 4 0 »),
 * fermé pour un anneau ; vide si la partie est trop petite ou hors de la tuile.
 */
export function trace(points: number[], echelle: number, ferme: boolean, tolerance = 0.6): string {
  // Cadre de la partie : rien si elle est entièrement hors de la tuile (marge des tuiles vectorielles).
  const cadre = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i]!;
    const y = points[i + 1]!;
    cadre[0] = Math.min(cadre[0]!, x);
    cadre[1] = Math.min(cadre[1]!, y);
    cadre[2] = Math.max(cadre[2]!, x);
    cadre[3] = Math.max(cadre[3]!, y);
  }
  const [xmin, ymin, xmax, ymax] = cadre.map((v) => v * echelle) as [number, number, number, number];
  if (xmax < -2 || ymax < -2 || xmin > TAILLE_TUILE + 2 || ymin > TAILLE_TUILE + 2) return "";
  const simple = simplifier(points, tolerance / echelle);
  const entiers: number[] = [];
  for (let i = 0; i < simple.length; i += 2) {
    const x = Math.round(simple[i]! * echelle);
    const y = Math.round(simple[i + 1]! * echelle);
    const n = entiers.length;
    if (n && entiers[n - 2] === x && entiers[n - 1] === y) continue;
    entiers.push(x, y);
  }
  if (entiers.length < (ferme ? 6 : 4)) return "";
  let d = `M${entiers[0]} ${entiers[1]}l`;
  for (let i = 2; i < entiers.length; i += 2) {
    const dx = entiers[i]! - entiers[i - 2]!;
    const dy = entiers[i + 1]! - entiers[i - 1]!;
    d += `${i > 2 && dx >= 0 ? " " : ""}${dx}${dy >= 0 ? " " : ""}${dy}`;
  }
  return ferme ? `${d}z` : d;
}

/** Image SVG d'une tuile au niveau z, à partir de ses couches (lues avec `filtreTraits(z)`). */
export function svgDeLaTuile(couches: CoucheGeometrie[], z: number): string {
  const traces: Partial<Record<Trait, string[]>> = {};
  for (const couche of couches) {
    const echelle = TAILLE_TUILE / couche.etendue;
    for (const objet of couche.objets) {
      const style = trait(couche.nom, objet.proprietes, objet.type, z);
      if (!style) continue;
      const liste = (traces[style] ??= []);
      // Forêts et parcs plus simplifiés quand la carte couvre une grande zone (tuiles plus légères).
      const tolerance = style === "foret" && z < 11 ? 1.2 : 0.6;
      for (const partie of objet.parties) {
        const d = trace(partie, echelle, objet.type === 3, tolerance);
        if (d) liste.push(d);
      }
    }
  }
  const chemins = TRAITS.filter((s) => traces[s]?.length).map((s) => `<path ${apparence(s, z)} vector-effect="non-scaling-stroke" d="${traces[s]!.join("")}"/>`);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TAILLE_TUILE} ${TAILLE_TUILE}" width="${TAILLE_TUILE}" height="${TAILLE_TUILE}">` +
    `<g stroke-linejoin="round" stroke-linecap="round">${chemins.join("")}</g></svg>`
  );
}

/** Longueur d'une ligne [x0, y0, x1, y1…]. */
function longueur(points: number[]): number {
  let l = 0;
  for (let i = 2; i < points.length; i += 2) l += Math.hypot(points[i]! - points[i - 2]!, points[i + 1]! - points[i - 1]!);
  return l;
}

/** Point au milieu d'une ligne (en longueur). */
function milieu(points: number[]): [number, number] {
  const moitie = longueur(points) / 2;
  let l = 0;
  for (let i = 2; i < points.length; i += 2) {
    const s = Math.hypot(points[i]! - points[i - 2]!, points[i + 1]! - points[i - 1]!);
    if (l + s >= moitie && s > 0) {
      const t = (moitie - l) / s;
      return [points[i - 2]! + t * (points[i]! - points[i - 2]!), points[i - 1]! + t * (points[i + 1]! - points[i - 1]!)];
    }
    l += s;
  }
  return [points[0] ?? 0, points[1] ?? 0];
}

/** Noms d'un objet : local, puis français et anglais s'ils sont différents. */
function noms(p: Record<string, string | number | boolean>): Pick<LieuTuile, "nom" | "fr" | "en"> {
  const nom = String(p["name"] ?? "").trim();
  const fr = String(p["name:fr"] ?? "").trim();
  const en = String(p["name:en"] ?? "").trim();
  return { nom, ...(fr && fr !== nom ? { fr } : {}), ...(en && en !== nom ? { en } : {}) };
}

const arrondi = (n: number) => Math.round(n * 10) / 10;

/** Lieux nommés d'une tuile (lue avec `filtreLieux(z)`) : un lac ou une rivière au milieu de sa plus longue partie. */
export function lieuxDeLaTuile(couches: CoucheGeometrie[]): LieuTuile[] {
  const lieux: LieuTuile[] = [];
  const eaux = new Map<string, LieuTuile>();
  for (const couche of couches) {
    const echelle = TAILLE_TUILE / couche.etendue;
    for (const objet of couche.objets) {
      const classe = String(objet.proprietes["class"] ?? "");
      let partie: number[] = [];
      let plusLongue = -1;
      for (const p of objet.parties) {
        const l = p.length > 2 ? longueur(p) : 0;
        if (l > plusLongue) {
          plusLongue = l;
          partie = p;
        }
      }
      if (partie.length < 2) continue;
      const [x, y] = partie.length === 2 ? [partie[0]!, partie[1]!] : milieu(partie);
      if (x < 0 || y < 0 || x >= couche.etendue || y >= couche.etendue) continue;
      const lieu: LieuTuile = {
        x: arrondi(x * echelle),
        y: arrondi(y * echelle),
        classe,
        rang: couche.nom === "place" ? Number(objet.proprietes["rank"] ?? 99) : Math.round(plusLongue * echelle),
        ...noms(objet.proprietes),
      };
      if (couche.nom === "place") {
        lieux.push(lieu);
        continue;
      }
      const cle = `${classe}:${lieu.nom}`;
      const connu = eaux.get(cle);
      if (!connu || connu.rang < lieu.rang) eaux.set(cle, lieu);
    }
  }
  return [...lieux, ...eaux.values()];
}

// ——— Vue de la carte ———

/** Coordonnées « monde » Web Mercator au niveau z (256 × 2^z unités de large). */
export function mercator(longitude: number, latitude: number, z: number): [number, number] {
  const monde = TAILLE_TUILE * 2 ** z;
  const lat = (Math.max(-85.0511, Math.min(85.0511, latitude)) * Math.PI) / 180;
  return [((longitude + 180) / 360) * monde, ((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * monde];
}

/** Unités « monde » par kilomètre, à cette latitude et à ce niveau. */
export function unitesParKm(latitude: number, z: number): number {
  return (TAILLE_TUILE * 2 ** z) / (TOUR_KM * Math.max(0.05, Math.cos((latitude * Math.PI) / 180)));
}

/** Niveau de zoom du fond : le plus détaillé où une tuile fait au moins la moitié de la largeur de la carte. */
export function zoomDuFond(latitude: number, rayon: number): number {
  const coteKm = (2 * rayon) / PART_DU_CERCLE;
  const z = Math.floor(Math.log2((2 * TOUR_KM * Math.max(0.05, Math.cos((latitude * Math.PI) / 180))) / coteKm));
  return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
}

/** Une tuile du fond : ses numéros pour l'adresse et sa place dans la carte. */
export interface TuileFond {
  z: number;
  /** Numéros pour l'adresse (x ramené dans le monde). */
  x: number;
  y: number;
  /** Coin haut gauche dans les coordonnées « monde ». */
  gauche: number;
  haut: number;
}

/** Tuiles qui couvrent le carré de la carte [x, y, côté, côté] (au plus 9). */
export function tuilesDuFond(vue: [number, number, number, number], z: number): TuileFond[] {
  const [x0, y0, cote] = vue;
  const n = 2 ** z;
  const tuiles: TuileFond[] = [];
  for (let ty = Math.floor(y0 / TAILLE_TUILE); ty <= Math.floor((y0 + cote) / TAILLE_TUILE); ty++) {
    if (ty < 0 || ty >= n) continue;
    for (let tx = Math.floor(x0 / TAILLE_TUILE); tx <= Math.floor((x0 + cote) / TAILLE_TUILE); tx++) {
      tuiles.push({ z, x: ((tx % n) + n) % n, y: ty, gauche: tx * TAILLE_TUILE, haut: ty * TAILLE_TUILE });
    }
  }
  return tuiles.slice(0, 9);
}

/** Adresse de l'image d'une tuile du fond, servie par notre serveur. */
export const adresseTuileFond = (t: Pick<TuileFond, "z" | "x" | "y">) => `/fond/${t.z}/${t.x}/${t.y}.svg`;

/** Numéros d'une tuile demandée (/fond/12/2117/1453.svg), ou rien s'ils ne sont pas valables. */
export function lireTuileFond(z: string | undefined, x: string | undefined, y: string | undefined): { z: number; x: number; y: number } | undefined {
  const [ny, extension] = (y ?? "").split(".");
  const n = [z, x, ny].map((v) => (/^\d{1,5}$/.test(v ?? "") ? Number(v) : NaN));
  const [nz, nx, nyy] = n as [number, number, number];
  if (extension !== "svg" || n.some(Number.isNaN) || nz < ZOOM_MIN || nz > ZOOM_MAX || nx >= 2 ** nz || nyy >= 2 ** nz) return undefined;
  return { z: nz, x: nx, y: nyy };
}

/** Nom d'un lieu posé sur la carte, en pourcentage de sa largeur et de sa hauteur. */
export interface NomSurCarte {
  nom: string;
  x: number;
  y: number;
  /** Ville ou quartier (capitales) ; sinon lac ou rivière (italique). */
  eau: boolean;
  /** Montré aussi sur téléphone (les plus importants seulement). */
  telephone: boolean;
}

/** Importance d'un lieu pour le choix des noms (plus petit d'abord). */
function priorite(l: LieuTuile): number {
  const ordre = ["city", "lake", "town", "river", "suburb", "village", "reservoir", "bay", "lagoon"];
  const i = ordre.indexOf(l.classe);
  const base = (i < 0 ? ordre.length : i) * 1000;
  return base + (VILLES.includes(l.classe) ? Math.min(999, l.rang) : -Math.min(999, l.rang));
}

/**
 * Noms posés sur la carte (au plus `maximum`), des plus importants aux moins importants, sans
 * qu'ils se chevauchent ni couvrent le lieu choisi ou les cadres `occupes` (noms des zones floues) :
 * centrés sur le lieu, sinon juste au-dessus ou au-dessous. Largeurs estimées pour une carte de
 * 600 px (maquette).
 */
export function nomsSurCarte(
  tuiles: { tuile: TuileFond; lieux: LieuTuile[] }[],
  vue: [number, number, number, number],
  langue: "fr" | "en",
  maximum = 9,
  occupes: { x: number; y: number; l: number; h: number }[] = [],
): NomSurCarte[] {
  const [x0, y0, cote] = vue;
  const px = 600 / cote;
  const candidats = tuiles
    .flatMap(({ tuile, lieux }) => lieux.map((l) => ({ l, x: (tuile.gauche + l.x - x0) * px, y: (tuile.haut + l.y - y0) * px })))
    .filter(({ x, y }) => x > 10 && x < 590 && y > 10 && y < 550)
    .sort((a, b) => priorite(a.l) - priorite(b.l));
  // Déjà pris : le lieu choisi au centre, et le crédit en bas à droite.
  const pris = [
    { x: 290, y: 290, l: 20, h: 20 },
    { x: 220, y: 560, l: 380, h: 40 },
    ...occupes,
  ];
  const vus = new Set<string>();
  const noms: NomSurCarte[] = [];
  for (const { l, x, y } of candidats) {
    const nom = (langue === "fr" ? l.fr : l.en) ?? l.nom;
    if (vus.has(nom)) continue;
    const eau = !VILLES.includes(l.classe);
    const largeur = nom.length * (eau ? 7 : 8) + 8;
    const place = [0, -20, 20]
      .map((dy) => ({ x: x - largeur / 2, y: y + dy - 9, l: largeur, h: 18 }))
      .find((b) => b.x >= 4 && b.x + b.l <= 596 && b.y >= 4 && !pris.some((p) => b.x < p.x + p.l && b.x + b.l > p.x && b.y < p.y + p.h && b.y + b.h > p.y));
    if (!place) continue;
    pris.push(place);
    vus.add(nom);
    noms.push({ nom, x: Math.round((x / 6) * 10) / 10, y: Math.round(((place.y + 9) / 6) * 10) / 10, eau, telephone: noms.length < 5 });
    if (noms.length >= maximum) break;
  }
  return noms;
}
