// Citations des données du mois pour « Sources et crédits » (QUE-44) : lues dans
// /donnees/sources.json, écrit par l'import mensuel (tools/donnees/import.ts). Chaque
// téléchargement GBIF et l'édition du Catalogue of Life y ont leur DOI, affiché comme lien : les
// citations se mettent à jour seules après chaque import. Fonctions pures, testées dans
// tests/unit/pages-texte.test.ts.
import type { Langue } from "../i18n/langues.ts";
import { dateLisible, type SectionTexte } from "./pages-texte.ts";

interface Citation {
  citation?: string;
  licence?: string;
}

/** Ce que la page lit dans sources.json (les autres champs sont ignorés). */
export interface FichierSources {
  construction?: string;
  catalogue_of_life?: Citation & { edition?: string; doi?: string };
  gbif?: (Citation & { doi?: string; lignes?: number; creation?: string })[];
  wcvp?: Citation;
  wikidata?: Citation;
  wikidata_faits?: Citation;
  geonames?: Citation;
}

/** « CC BY-NC 4.0 » pour http://creativecommons.org/licenses/by-nc/4.0/legalcode ; sinon tel quel. */
export function licenceLisible(licence: string): string {
  const m = /creativecommons\.org\/(licenses|publicdomain)\/([a-z-]+)\/([\d.]+)/i.exec(licence);
  if (!m) return licence;
  return m[1] === "publicdomain" ? "CC0" : `CC ${(m[2] ?? "").toUpperCase()} ${m[3]}`;
}

/** Les adresses https://doi.org/… d'une citation deviennent des liens ([adresse](adresse)). */
export const avecLiensDoi = (texte: string) => texte.replace(/https:\/\/doi\.org\/[^\s,;)]+/g, (url) => `[${url}](${url})`);

/**
 * Citations de l'import du mois, une par ligne (écriture des liens de src/lib/pages-texte.ts) :
 * Catalogue of Life, chaque téléchargement GBIF (avec son nombre de lignes et sa licence), puis
 * WCVP, Wikidata et GeoNames s'ils sont dans le fichier. Vide sans fichier.
 */
export function citations(sources: FichierSources | undefined, langue: Langue): string[] {
  if (!sources) return [];
  const nombre = new Intl.NumberFormat(langue === "fr" ? "fr-CH" : "en-GB");
  const lignes = langue === "fr" ? "lignes" : "rows";
  const suite = (...morceaux: (string | undefined)[]) => morceaux.filter(Boolean).join(", ");
  const resultat: string[] = [];
  const col = sources.catalogue_of_life;
  if (col?.citation) {
    const licence = col.licence ? licenceLisible(col.licence) : "";
    resultat.push(licence ? `${avecLiensDoi(col.citation)} — ${licence}` : avecLiensDoi(col.citation));
  }
  for (const g of sources.gbif ?? []) {
    if (!g.citation) continue;
    const details = suite(g.lignes ? `${nombre.format(g.lignes)} ${lignes}` : undefined, g.licence && licenceLisible(g.licence));
    resultat.push(details ? `${avecLiensDoi(g.citation)} — ${details}` : avecLiensDoi(g.citation));
  }
  for (const autre of [sources.wcvp, sources.wikidata, sources.wikidata_faits, sources.geonames]) {
    if (!autre?.citation) continue;
    const licence = autre.licence && !autre.citation.includes(autre.licence) ? licenceLisible(autre.licence) : "";
    resultat.push(licence ? `${avecLiensDoi(autre.citation)} — ${licence}` : avecLiensDoi(autre.citation));
  }
  return resultat;
}

/** Date de l'import (AAAA-MM-JJ), si le fichier la donne. */
export const dateImport = (sources: FichierSources | undefined) =>
  sources?.construction && /^\d{4}-\d{2}-\d{2}/.test(sources.construction) ? sources.construction.slice(0, 10) : undefined;

/**
 * Section « Citations et DOI » de la page des sources : date de l'import et une citation par
 * ligne ; sans fichier (paquet d'exemple, données absentes), un texte d'attente.
 */
export function sectionCitations(
  sources: FichierSources | undefined,
  langue: Langue,
  textes: { id: string; titre: string; date: string; intro: string; sansDonnees: string },
): SectionTexte {
  const liste = citations(sources, langue);
  if (liste.length === 0) return { id: textes.id, titre: textes.titre, paragraphes: [textes.sansDonnees] };
  const date = dateImport(sources);
  const intro = date ? `${textes.date.replace("{date}", dateLisible(date, langue))} ${textes.intro}` : textes.intro;
  return { id: textes.id, titre: textes.titre, paragraphes: [intro], liste };
}
