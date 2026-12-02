// Villes d'« Autour de moi » (lot 8, QUE-35 ; décision du 30.11.2026) : les villes de plus de
// 15 000 habitants de GeoNames (CC BY 4.0, https://www.geonames.org), pour chercher un lieu par
// son nom quand la personne ne partage pas sa position, et pour nommer le lieu d'une recherche
// (« 46.20°N · 6.14°E — Genève »). Préparées chaque mois dans le paquet de données : le serveur
// les lit comme les autres fichiers, sans appeler aucun service.
//
// Entrées (téléchargées s'il ont plus de 30 jours, dans data/geonames/) :
// - cities15000.zip (~3 Mo) : nom, coordonnées, pays, région, habitants ;
// - admin1CodesASCII.txt (~150 Ko) : noms des régions (pour départager deux villes homonymes) ;
// - alternateNamesV2.zip (~200 Mo, lu en flux sans être gardé) : noms français, anglais et dans
//   quelques langues proches, pour la recherche ; seuls ceux des villes retenues sont gardés
//   (data/geonames/noms.tsv).
//
// Sorties (format dans src/lib/autour/villes.ts) : villes/recherche/<2 lettres>.json et
// villes/cases/<lat>_<lon>.json.
//
// Utilisation seule : node tools/donnees/villes.ts [dossier de sortie]
import { createWriteStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as FluxWeb } from "node:stream/web";
import { cleVille, fichierCase, fichierRecherche, MARGE_CASE, type VilleCase, type VilleRecherche } from "../../src/lib/autour/villes.ts";
import { AGENT, ouvrirParNom, sourceDistante, sourceLocale } from "./zip.ts";

const ADRESSE = "https://download.geonames.org/export/dump/";
export const CITATION_GEONAMES = "GeoNames (https://www.geonames.org), villes de plus de 15 000 habitants, CC BY 4.0";

/** Langues dont les noms servent à la recherche ; le français et l'anglais sont aussi affichés. */
const LANGUES_RECHERCHE = new Set(["fr", "en", "de", "es", "it", "pt", "nl"]);

/** Lieux habités écartés : quartiers d'une ville (PPLX), lieux historiques, abandonnés ou détruits. */
const CODES_ECARTES = new Set(["PPLX", "PPLH", "PPLQ", "PPLW", "PPLCH"]);

const VILLES_MIN = 20_000;

async function telecharger(fichier: string, dossier: string): Promise<string> {
  const chemin = join(dossier, fichier);
  if (existsSync(chemin) && Date.now() - statSync(chemin).mtimeMs < 30 * 86_400_000) return chemin;
  mkdirSync(dossier, { recursive: true });
  const reponse = await fetch(ADRESSE + fichier, { headers: { "User-Agent": AGENT } });
  if (!reponse.ok || !reponse.body) throw new Error(`GeoNames ${fichier} : ${reponse.status}`);
  await pipeline(Readable.fromWeb(reponse.body as FluxWeb), createWriteStream(chemin));
  return chemin;
}

interface Ville {
  id: string;
  nom: string;
  ascii: string;
  pays: string;
  region: string;
  latitude: number;
  longitude: number;
  habitants: number;
}

/** Nom dans une langue : [nom, priorité] ; nom préféré d'abord, nom court ensuite. */
type NomLangue = { nom: string; rang: number };

const arrondi = (n: number) => Math.round(n * 100) / 100;

/**
 * Noms des villes retenues dans les langues de la recherche, gardés dans noms.tsv (id, langue,
 * nom, rang) : l'archive complète (~200 Mo) n'est lue qu'une fois par mois.
 */
async function nomsAlternatifs(ids: Set<string>, dossier: string): Promise<Map<string, Map<string, NomLangue[]>>> {
  const cache = join(dossier, "noms.tsv");
  const frais = existsSync(cache) && Date.now() - statSync(cache).mtimeMs < 30 * 86_400_000;
  const noms = new Map<string, Map<string, NomLangue[]>>();
  const ajouter = (id: string, langue: string, nom: string, rang: number) => {
    const parLangue = noms.get(id) ?? new Map<string, NomLangue[]>();
    noms.set(id, parLangue);
    parLangue.set(langue, [...(parLangue.get(langue) ?? []), { nom, rang }]);
  };
  if (frais) {
    for (const ligne of readFileSync(cache, "utf8").split("\n")) {
      const [id, langue, nom, rang] = ligne.split("\t");
      if (id && langue && nom && ids.has(id)) ajouter(id, langue, nom, Number(rang));
    }
    return noms;
  }
  const { flux } = await ouvrirParNom(await sourceDistante(ADRESSE + "alternateNamesV2.zip"), "alternateNamesV2.txt");
  const lignes: string[] = [];
  for await (const ligne of createInterface({ input: flux, crlfDelay: Infinity })) {
    // alternateNameId, geonameid, isolanguage, alternate name, isPreferredName, isShortName, isColloquial, isHistoric, from, to
    const champs = ligne.split("\t");
    const [, id, langue, nom, prefere, court, familier, historique] = champs;
    if (!id || !langue || !nom || !ids.has(id) || !LANGUES_RECHERCHE.has(langue) || familier === "1" || historique === "1") continue;
    const rang = (prefere === "1" ? 0 : 2) + (court === "1" ? 1 : 0);
    const copie = (" " + nom).slice(1);
    ajouter(id, langue, copie, rang);
    lignes.push([id, langue, copie, rang].join("\t"));
  }
  writeFileSync(cache, lignes.join("\n") + "\n");
  return noms;
}

/** Nom affiché dans une langue : le nom préféré, sinon le premier, sinon le nom GeoNames. */
function nomAffiche(noms: NomLangue[] | undefined, defaut: string): string {
  return [...(noms ?? [])].sort((a, b) => a.rang - b.rang)[0]?.nom ?? defaut;
}

export async function construireVilles(sortie: string, dossier = "tools/donnees/data/geonames"): Promise<Record<string, number>> {
  const villes: Ville[] = [];
  const { flux } = await ouvrirParNom(await sourceLocale(await telecharger("cities15000.zip", dossier)), "cities15000.txt");
  for await (const ligne of createInterface({ input: flux, crlfDelay: Infinity })) {
    const c = ligne.split("\t");
    // geonameid, name, asciiname, alternatenames, latitude, longitude, feature class, feature code, country code, cc2, admin1, …, population (14)
    if (c.length < 15 || c[6] !== "P" || CODES_ECARTES.has(c[7] ?? "")) continue;
    villes.push({
      id: c[0]!,
      nom: c[1]!,
      ascii: c[2]!,
      pays: c[8]!,
      region: `${c[8]}.${c[10]}`,
      latitude: arrondi(Number(c[4])),
      longitude: arrondi(Number(c[5])),
      habitants: Number(c[14]) || 0,
    });
  }
  if (villes.length < VILLES_MIN) throw new Error(`GeoNames : seulement ${villes.length} villes lues.`);

  const regions = new Map<string, string>();
  for (const ligne of readFileSync(await telecharger("admin1CodesASCII.txt", dossier), "utf8").split("\n")) {
    const [code, nom] = ligne.split("\t");
    if (code && nom) regions.set(code, nom);
  }
  const noms = await nomsAlternatifs(new Set(villes.map((v) => v.id)), dossier);

  const recherche = new Map<string, VilleRecherche[]>();
  const cases = new Map<string, VilleCase[]>();
  let cles = 0;
  for (const v of villes) {
    const parLangue = noms.get(v.id);
    const fr = nomAffiche(parLangue?.get("fr"), v.nom);
    const en = nomAffiche(parLangue?.get("en"), v.nom);
    const variantes = new Set([v.nom, v.ascii, ...[...(parLangue?.values() ?? [])].flat().map((n) => n.nom)].map(cleVille).filter((c) => c.length >= 2));
    cles += variantes.size;
    // Une entrée par fichier (deux premières lettres), avec les seules clés de ce fichier.
    const parFichier = new Map<string, string[]>();
    for (const cle of variantes) {
      const fichier = fichierRecherche(cle)!;
      parFichier.set(fichier, [...(parFichier.get(fichier) ?? []), cle]);
    }
    for (const [fichier, clesFichier] of parFichier) {
      const liste = recherche.get(fichier) ?? [];
      recherche.set(fichier, liste);
      liste.push([fr, en, v.pays, regions.get(v.region) ?? "", v.latitude, v.longitude, v.habitants, clesFichier]);
    }
    // La case de la ville et ses voisines si la ville est à moins d'un degré de leur bord.
    const fichiers = new Set<string>();
    for (const dLat of [-MARGE_CASE, 0, MARGE_CASE]) {
      for (const dLon of [-MARGE_CASE, 0, MARGE_CASE]) {
        const lat = v.latitude + dLat;
        const lon = ((v.longitude + dLon + 540) % 360) - 180;
        if (lat >= -90 && lat < 90) fichiers.add(fichierCase(lat, lon));
      }
    }
    for (const fichier of fichiers) {
      const liste = cases.get(fichier) ?? [];
      cases.set(fichier, liste);
      liste.push([fr, en, v.pays, v.latitude, v.longitude, v.habitants]);
    }
  }

  rmSync(join(sortie), { recursive: true, force: true });
  mkdirSync(join(sortie, "recherche"), { recursive: true });
  mkdirSync(join(sortie, "cases"), { recursive: true });
  let octets = 0;
  for (const [fichier, liste] of recherche) {
    const texte = JSON.stringify(liste.sort((a, b) => b[6] - a[6]));
    octets += texte.length;
    writeFileSync(join(sortie, "recherche", `${fichier}.json`), texte);
  }
  for (const [fichier, liste] of cases) {
    const texte = JSON.stringify(liste.sort((a, b) => b[5] - a[5]));
    octets += texte.length;
    writeFileSync(join(sortie, "cases", `${fichier}.json`), texte);
  }
  return {
    villes: villes.length,
    avec_nom_francais: villes.filter((v) => noms.get(v.id)?.has("fr")).length,
    cles,
    fichiers_recherche: recherche.size,
    fichiers_cases: cases.size,
    ko: Math.round(octets / 1024),
  };
}

/** Villes d'exemple pour les tests (tests/fixtures/donnees/villes) : quelques fichiers, villes de plus de 100 000 habitants. */
export function extraitVilles(source: string, sortie: string, recherche = ["ge", "pa", "lo", "sp"], cases = ["40_0"], habitants = 100_000) {
  rmSync(sortie, { recursive: true, force: true });
  for (const [dossier, fichiers, colonne] of [
    ["recherche", recherche, 6],
    ["cases", cases, 5],
  ] as const) {
    mkdirSync(join(sortie, dossier), { recursive: true });
    for (const fichier of fichiers) {
      const villes = JSON.parse(readFileSync(join(source, dossier, `${fichier}.json`), "utf8")) as (string | number | string[])[][];
      writeFileSync(join(sortie, dossier, `${fichier}.json`), JSON.stringify(villes.filter((v) => Number(v[colonne]) >= habitants)) + "\n");
    }
  }
}

if (import.meta.main) {
  // Sans dossier : écrit dans le paquet local (tools/donnees/data/paquet/villes).
  const sortie = process.argv[2] ?? "tools/donnees/data/paquet/villes";
  console.log(await construireVilles(sortie));
  // Repère de taille du cas le plus courant.
  console.log(
    "geneve :",
    (JSON.parse(readFileSync(join(sortie, "recherche", "ge.json"), "utf8")) as VilleRecherche[]).filter((v) => v[7].includes("geneve")),
  );
}
