// Photo d'une ligne d'espèce (recherche, continent, Autour de moi ; QUE-47, maquette validée le
// 07.12.2026) : petite vignette sur téléphone, aperçu au survol ou au focus du nom sur ordinateur.
// Seulement les photos Commons : le fichier est connu sans appel (index, listes), l'auteur et la
// licence viennent d'un seul appel à Commons pour toute la liste (serveur.ts). Fonction pure,
// testée dans tests/unit/photos.test.ts.
import type { Langue } from "../../i18n/langues.ts";
import { t } from "../../i18n/textes.ts";
import { remplir } from "./affichage.ts";
import { relaisCommons, texteBrut, type Photo } from "./photos.ts";

export interface ImageLigne {
  /** Vignette de 120 px (56 px affichés sur téléphone). */
  vignette: string;
  /** Aperçu de 250 px (240 px affichés), et 500 px pour les écrans denses si l'original est assez grand. */
  apercu: string;
  srcsetApercu: string;
  /** Crédit court : « Photo : auteur, licence ». */
  credit: string;
}

export function imageLigne(fichier: string, photo: Photo, langue: Langue): ImageLigne {
  const apercu = relaisCommons(fichier, 250);
  const srcsetApercu = [`${apercu} 250w`, ...(photo.largeur >= 500 ? [`${relaisCommons(fichier, 500)} 500w`] : [])].join(", ");
  return {
    vignette: relaisCommons(fichier, 120),
    apercu,
    srcsetApercu,
    credit: remplir(t(langue).fiche.photoCourt, { auteur: texteBrut(photo.auteur, 32), licence: photo.licence }),
  };
}
