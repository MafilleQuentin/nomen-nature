// Page « Autour de moi » (lot 8, QUE-35 ; décisions du 30.11.2026) : ce que demande l'adresse,
// sans rien lire (fonctions pures, testées par tests/unit/autour.test.ts). Le serveur complète
// ensuite avec les fichiers des villes (src/lib/autour/serveur.ts).
//
// - sans paramètre : la demande de position (le navigateur la donne, arrondie, à ?lat=…&lon=…),
//   et, en cas de refus, le choix d'un lieu ;
// - ?ville=gen : les villes dont un nom commence par ce texte (liste GeoNames du paquet de données) ;
// - ?carte : la carte du monde pour choisir un continent, ?carte=europe : sa carte, où un clic
//   donne le point (sans JavaScript, chaque pays mène à son centre) ;
// - ?lat=46.20&lon=6.14 : le lieu choisi et les espèces observées autour (QUE-36 : ?rayon=25&groupe=oiseaux&n=36).
import type { Langue } from "../../i18n/langues.ts";
import { CONTINENTS, continentDeLAdresse, type CodeContinent } from "../carte/continents.ts";
import { carteDuContinent } from "../carte/donnees.ts";
import { centreDuPays } from "../carte/pays.ts";
import { lien } from "../liens.ts";
import type { Puce, LigneResultat } from "../recherche/resultats.ts";
import type { Rayon, VueLocale } from "./especes.ts";
import type { NomSurCarte } from "./fond.ts";
import { adressePosition, estArrondie, formaterPosition, lirePosition, parametresPosition, type Position } from "./position.ts";

/** Ville proposée par la recherche : son nom, sa région et son pays, et l'adresse de sa page. */
export interface VilleTrouvee {
  nom: string;
  detail: string;
  lien: string;
}

export type ContenuAutour =
  | { mode: "demande" }
  | { mode: "ville"; texte: string; villes: VilleTrouvee[] }
  | { mode: "carte"; continent?: CodeContinent; liens: Record<string, string> }
  | { mode: "lieu"; position: Position; coordonnees: string; nomLieu?: string; especes?: EspecesProches | "indisponible" };

/** Espèces proches d'un lieu (QUE-36), prêtes à afficher. */
export interface EspecesProches {
  rayon: Rayon;
  /** Rien dans le rayon demandé : rayon élargi (de 5 à 25 ou 100 km), sans rayon dans l'adresse. */
  elargi: boolean;
  /** Espèces observées dans le rayon, selon GBIF (« plus de 1 000 » au-delà). */
  observees: { nombre: number; auMoins: boolean };
  lignes: LigneResultat[];
  /** Espèces de la liste (connues du site, groupe choisi). */
  total: number;
  plus?: { lien: string; nombre: number } | undefined;
  rayons: Puce[];
  groupes: Puce[];
  carte: VueLocale;
  /** Noms des lieux posés sur le fond OpenStreetMap de la carte. */
  nomsLieux: NomSurCarte[];
  /** Lieu nommé dans le titre de la carte (« Genève » ou « 46.20°N · 6.14°E »). */
  nomCarte: string;
}

/** Ce que demande l'adresse : un contenu (villes et nom du lieu encore vides), une redirection (position à arrondir) ou une page inconnue. */
export type DemandeAutour = ContenuAutour | { redirection: string } | "inconnu";

/** Liens de la carte d'un continent en mode choix : chaque pays mène à son centre. */
function liensVersLesCentres(code: CodeContinent, langue: Langue): Record<string, string> {
  const liens: Record<string, string> = {};
  for (const p of carteDuContinent(code).pays) {
    const centre = p.membre && p.code ? centreDuPays(p.code.toLowerCase()) : undefined;
    if (centre) liens[p.code.toLowerCase()] = adressePosition({ latitude: centre[1], longitude: centre[0] }, langue);
  }
  return liens;
}

export function lireDemande(url: URL, langue: Langue): DemandeAutour {
  const parametres = url.searchParams;
  if (parametres.has("lat") || parametres.has("lon")) {
    const position = lirePosition(parametres);
    if (!position) return "inconnu";
    if (!estArrondie(parametres, position)) return { redirection: adressePosition(position, langue) };
    return { mode: "lieu", position, coordonnees: formaterPosition(position) };
  }
  if (parametres.has("ville")) return { mode: "ville", texte: (parametres.get("ville") ?? "").trim().slice(0, 80), villes: [] };
  if (parametres.has("carte")) {
    const adresse = parametres.get("carte") ?? "";
    if (!adresse) return { mode: "carte", liens: {} };
    const continent = continentDeLAdresse(adresse, langue);
    if (!continent) return "inconnu";
    return { mode: "carte", continent: continent.code, liens: liensVersLesCentres(continent.code, langue) };
  }
  return { mode: "demande" };
}

/** Adresse du choix sur la carte : le monde, ou un continent. */
export function lienCarte(langue: Langue, continent?: CodeContinent): string {
  return `${lien("autourDeMoi", langue)}?carte${continent ? `=${CONTINENTS[continent].adresse[langue]}` : ""}`;
}

/** Même page dans les autres langues (choix de la langue) : mêmes paramètres, continent traduit. */
export function adressesTraduites(contenu: ContenuAutour, langues: readonly Langue[]): Record<Langue, string> {
  return Object.fromEntries(
    langues.map((l) => {
      const base = lien("autourDeMoi", l);
      if (contenu.mode === "lieu") return [l, base + parametresPosition(contenu.position)];
      if (contenu.mode === "ville") return [l, `${base}?ville=${encodeURIComponent(contenu.texte)}`];
      if (contenu.mode === "carte") return [l, lienCarte(l, contenu.continent)];
      return [l, base];
    }),
  ) as Record<Langue, string>;
}
