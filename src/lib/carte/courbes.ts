// Courbes de niveau de la carte (lot 6, QUE-31) : calculées chaque mois par l'import
// (tools/carte/courbes.ts) et rangées dans le paquet de données (/donnees/carte/courbes.json).
// Lues par le serveur (binding ASSETS) et gardées en mémoire tant que le Worker tourne.
import { lireFichierDuSite } from "../especes/serveur.ts";
import type { CodeContinent } from "./continents.ts";

export interface Courbe {
  /** Courbe maîtresse (une sur quatre), plus visible. */
  maitresse: boolean;
  /** Chemin SVG compact en dixièmes d'unité du plan (à dessiner à l'échelle 0,1). */
  chemin: string;
}

export interface Courbes {
  /** Nombre d'espèces de chaque niveau, de la courbe la plus basse à la plus haute. */
  niveaux: number[];
  monde: Courbe[];
  continents: Record<CodeContinent, Courbe[]>;
}

// Seules les lectures terminées sont gardées, jamais une lecture en cours : Cloudflare interdit qu'une
// requête attende une promesse créée par une autre requête (erreur « This promise was created by a
// request that has since ended », page en erreur 500, Sentry NOMEN-NATURE-2 et 3).
let courbes: Courbes | undefined;

/** Courbes du mois, ou undefined si le paquet n'en a pas (la carte reste lisible sans ; réessayé à la page suivante). */
export async function lireCourbes(origine: URL): Promise<Courbes | undefined> {
  if (courbes) return courbes;
  try {
    const reponse = await lireFichierDuSite("/donnees/carte/courbes.json", origine);
    if (reponse.ok) courbes = (await reponse.json()) as Courbes;
  } catch {
    // Réseau : la carte s'affiche sans courbes.
  }
  return courbes;
}
