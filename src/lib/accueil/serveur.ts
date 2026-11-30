// Page d'accueil (lot 7, QUE-34 ; maquette de la direction E) : nombre d'espèces du paquet, carte du
// monde, espèces menacées près du visiteur et groupes. Le lieu proposé est le pays de la connexion
// (Cloudflare, jamais enregistré ; décision du 27.11.2026), sinon son continent, sinon le monde ;
// le visiteur peut en choisir un autre (?pays=fr), sans cookie.
import type { Langue } from "../../i18n/langues.ts";
import { t } from "../../i18n/textes.ts";
import { especesDuPays, type EspecePays } from "../carte/especes-pays.ts";
import type { FichierListe } from "../carte/panneau.ts";
import { nomDuPays } from "../carte/panneau.ts";
import { lireJson, paysDesListes } from "../carte/serveur.ts";
import type { Photo } from "../especes/photos.ts";
import { photosCommons } from "../especes/serveur.ts";
import { lien, lienGroupe } from "../liens.ts";
import { adresseGroupe, cleRegion, dossierDuLieu } from "../listes/liste.ts";
import { MONDE, type Lieu } from "../recherche/lieux.ts";
import { nomDuLieu, type Puce } from "../recherche/resultats.ts";

/** Espèces menacées montrées sur l'accueil (une rangée de quatre, maquette). */
export const MENACEES_ACCUEIL = 4;

export interface ContenuAccueil {
  /** Espèces observées dans le paquet du mois (surtitre « Atlas du vivant · 1,6 million d'espèces »). */
  especesObservees: number | undefined;
  lieu: Lieu;
  nomLieu: string;
  /** Le lieu a été choisi dans l'adresse (?pays=…), pas proposé d'après la connexion. */
  choisi: boolean;
  /** Pays proposés dans le choix du lieu, par nom. */
  pays: { code: string; nom: string }[];
  menacees: EspecePays[];
  photos: Map<string, Photo>;
  /** « Voir toutes les espèces menacées » de ce lieu. */
  toutes: string;
  groupes: Puce[];
}

/** Contenu de l'accueil ; `visiteur` : pays et continent de la connexion (Cloudflare). */
export async function chargerAccueil(url: URL, langue: Langue, visiteur: Lieu[]): Promise<ContenuAccueil> {
  const [regions, sources, codes] = await Promise.all([
    lireJson<Record<string, { especes: number }>>("/donnees/listes/regions.json", url),
    lireJson<{ chiffres?: { especes_observees?: number } }>("/donnees/sources.json", url),
    paysDesListes(url),
  ]);
  const demande = (url.searchParams.get("pays") ?? "").toLowerCase();
  const choisi = Boolean(demande && codes?.includes(demande));
  // Le lieu choisi, sinon le pays puis le continent de la connexion, sinon le monde : le premier
  // dont la liste des menacées se lit (paquet incomplet, données d'exemple).
  const candidats: Lieu[] = [...(choisi ? [{ type: "pays", code: demande.toUpperCase() } as Lieu] : visiteur.filter((l) => regions?.[cleRegion(l)])), MONDE];
  let lieu: Lieu = MONDE;
  let fichier: FichierListe | undefined;
  for (const candidat of regions ? candidats : []) {
    fichier = await lireJson<FichierListe>(`${dossierDuLieu(candidat)}/menacees.json`, url);
    lieu = candidat;
    if (fichier) break;
  }
  const menacees = especesDuPays(fichier ? [fichier] : [], "menacees").slice(0, MENACEES_ACCUEIL);
  const groupes = Object.entries(t(langue).groupes as Record<string, string>).map(([cle, libelle]) => ({
    libelle,
    lien: lienGroupe(adresseGroupe(cle, langue), langue),
    actif: false,
  }));
  const comparer = new Intl.Collator(langue).compare;
  return {
    especesObservees: sources?.chiffres?.especes_observees,
    lieu,
    nomLieu: nomDuLieu(lieu, langue),
    choisi,
    pays: (codes ?? []).map((code) => ({ code, nom: nomDuPays(code, langue) })).sort((a, b) => comparer(a.nom, b.nom)),
    menacees,
    photos: await photosCommons(menacees.map((e) => e.photo)),
    toutes: lieu.type === "monde" ? lien("menacees", langue) : `${lien("menacees", langue)}?lieu=${lieu.code}`,
    groupes,
  };
}
