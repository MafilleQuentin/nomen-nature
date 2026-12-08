// Calque « Diversité » de la carte d'un continent (Figma « Continent — Europe, calque diversité »,
// 141:1221 ordinateur et 143:1328 téléphone, validé le 08.12.2026) : chaque pays prend la couleur
// de son nombre d'espèces recensées, en 5 paliers fixes, les mêmes sur toutes les cartes.

/** Bornes basses des paliers 2 à 5 : moins de 2 000, 2 000 à 5 000, 5 000 à 15 000, 15 000 à 40 000, plus de 40 000. */
export const BORNES_PALIERS = [2000, 5000, 15000, 40000] as const;

export type Palier = 1 | 2 | 3 | 4 | 5;

/** Palier d'un pays selon son nombre d'espèces recensées, ou undefined s'il n'en a aucune. */
export function palier(especes: number | undefined): Palier | undefined {
  if (!especes || especes <= 0) return undefined;
  return (1 + BORNES_PALIERS.filter((borne) => especes >= borne).length) as Palier;
}

/** Bornes d'un palier pour la légende : [min, max], max undefined pour le dernier. */
export function bornesDuPalier(p: Palier): [number, number | undefined] {
  return [p === 1 ? 0 : BORNES_PALIERS[p - 2]!, BORNES_PALIERS[p - 1]];
}
