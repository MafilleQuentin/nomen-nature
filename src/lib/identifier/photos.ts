// Photos d'« Identifier une plante » (lot 9, QUE-38 ; décisions du 02.12.2026) : règles partagées
// par le navigateur (réduction avant l'envoi) et par le serveur (vérification, QUE-39). Fonctions
// pures, testées dans tests/unit/identifier.test.ts.
//
// D'après la documentation de Pl@ntNet : de 1 à 5 photos de la même plante par identification
// (comptée une seule fois), JPEG ou PNG, réduites par Pl@ntNet à 1 280 px sur le petit côté ;
// JPEG de qualité 90 recommandé.

/** Photos par identification, au plus. */
export const MAX_PHOTOS = 5;

/** Poids d'une photo choisie, au plus (avant réduction). */
export const MAX_OCTETS = 10 * 1024 * 1024;

/** Petit côté d'une photo réduite, en pixels (Pl@ntNet ne garde pas plus). */
export const PETIT_COTE = 1280;

/** Qualité JPEG des photos réduites (recommandation de Pl@ntNet). */
export const QUALITE_JPEG = 0.9;

/** Parties de la plante comprises par Pl@ntNet ; « auto » (je ne sais pas) par défaut. */
export const PARTIES = ["auto", "leaf", "flower", "fruit", "bark"] as const;
export type Partie = (typeof PARTIES)[number];

export const estPartie = (texte: string): texte is Partie => (PARTIES as readonly string[]).includes(texte);

/** Taille d'une photo réduite : le petit côté ramené à 1 280 px, jamais agrandie. */
export function dimensionsReduites(largeur: number, hauteur: number, petitCote = PETIT_COTE): [number, number] {
  const facteur = Math.min(1, petitCote / Math.min(largeur, hauteur));
  return [Math.max(1, Math.round(largeur * facteur)), Math.max(1, Math.round(hauteur * facteur))];
}

/** Le fichier choisi est-il une image (d'après son type annoncé ou son extension, HEIC compris) ? */
export function estImage(type: string, nom: string): boolean {
  return type.startsWith("image/") || /\.(jpe?g|png|heic|heif)$/i.test(nom);
}
