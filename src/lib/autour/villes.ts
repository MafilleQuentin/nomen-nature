// Villes d'« Autour de moi » (lot 8, QUE-35 ; décision du 30.11.2026) : les villes de plus de
// 15 000 habitants de GeoNames (CC BY 4.0), préparées chaque mois par l'import
// (tools/donnees/villes.ts) dans le paquet de données. Rien n'est envoyé à un service tiers :
//
// - recherche d'une ville par son nom (si la personne ne partage pas sa position) :
//   `villes/recherche/<deux premières lettres>.json` ;
// - ville la plus proche d'un point (« 46.20°N · 6.14°E — Genève ») : `villes/cases/<lat>_<lon>.json`,
//   une case de 10 degrés, avec les villes à moins d'un degré de ses bords.
//
// Partagé par l'outil d'import et par le serveur.

/** Ville trouvable par son nom : [nom français, nom anglais, pays (ISO), région, latitude, longitude, habitants, clés]. */
export type VilleRecherche = [string, string, string, string, number, number, number, string[]];

/** Ville d'une case : [nom français, nom anglais, pays (ISO), latitude, longitude, habitants]. */
export type VilleCase = [string, string, string, number, number, number];

/** Taille des cases de la recherche par position, en degrés, et marge autour de chaque case. */
export const TAILLE_CASE = 10;
export const MARGE_CASE = 1;

/** Nombre de lettres qui nomment un fichier de la recherche (et minimum à taper). */
export const LETTRES_FICHIER = 2;

/**
 * Clé de recherche d'un nom : minuscules, sans accents ni ponctuation ni espaces
 * (« Saint-Étienne » → « saintetienne », « Genève » → « geneve »). Vide pour un nom
 * dans une autre écriture que l'alphabet latin.
 */
export function cleVille(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/ß/g, "ss")
    .replace(/ø/g, "o")
    .replace(/ł/g, "l")
    .replace(/đ/g, "d")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "");
}

/** Nom du fichier de la recherche pour une clé (ses deux premières lettres), ou rien si elle est trop courte. */
export function fichierRecherche(cle: string): string | undefined {
  return cle.length >= LETTRES_FICHIER ? cle.slice(0, LETTRES_FICHIER) : undefined;
}

/** Nom du fichier de la case qui contient un point (« 40_0 » pour Genève). */
export function fichierCase(latitude: number, longitude: number): string {
  const bas = Math.floor(latitude / TAILLE_CASE) * TAILLE_CASE;
  const gauche = Math.floor(longitude / TAILLE_CASE) * TAILLE_CASE;
  return `${bas}_${gauche}`;
}

/**
 * Villes dont un nom commence par le texte tapé : celles dont un nom est exactement le texte
 * d'abord, puis les plus peuplées. Sans doublon.
 */
export function chercherVilles(villes: VilleRecherche[], texte: string, maximum = 10): VilleRecherche[] {
  const cle = cleVille(texte);
  if (cle.length < LETTRES_FICHIER) return [];
  const trouvees = villes
    .filter((v) => v[7].some((c) => c.startsWith(cle)))
    .map((v) => ({ ville: v, exacte: v[7].includes(cle) }))
    .sort((a, b) => Number(b.exacte) - Number(a.exacte) || b.ville[6] - a.ville[6]);
  const vues = new Set<string>();
  const resultat: VilleRecherche[] = [];
  for (const { ville } of trouvees) {
    const identite = `${ville[0]}|${ville[2]}|${ville[4]}|${ville[5]}`;
    if (vues.has(identite)) continue;
    vues.add(identite);
    resultat.push(ville);
    if (resultat.length >= maximum) break;
  }
  return resultat;
}

/** Distance entre deux points, en kilomètres (formule de haversine). */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Rayon où l'on préfère la ville la plus peuplée (une banlieue prend le nom de sa grande ville), puis rayon maximal. */
export const RAYON_GRANDE_VILLE = 15;
export const RAYON_VILLE = 50;

/**
 * Ville qui nomme un point : la plus peuplée à moins de 15 km, sinon la plus proche à moins de
 * 50 km, sinon aucune (en pleine mer, dans un désert).
 */
export function villeProche(villes: VilleCase[], latitude: number, longitude: number): VilleCase | undefined {
  const distances = villes.map((v) => ({ ville: v, km: distanceKm(latitude, longitude, v[3], v[4]) }));
  const proches = distances.filter((d) => d.km <= RAYON_GRANDE_VILLE).sort((a, b) => b.ville[5] - a.ville[5]);
  if (proches[0]) return proches[0].ville;
  return distances.filter((d) => d.km <= RAYON_VILLE).sort((a, b) => a.km - b.km)[0]?.ville;
}
