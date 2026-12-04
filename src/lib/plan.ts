// Plan du site (sitemap) et robots.txt (lot 10, QUE-43). Fonctions pures, sans dépendance au
// Worker : le site s'en sert pour /sitemap-index.xml et /sitemap-pages.xml, et l'outil des données
// (tools/donnees/plan.ts) pour écrire à l'avance les fichiers des fiches (/donnees/plan/…).
//
// Règles (journal des décisions, 24.11.2026 et 04.12.2026) :
// - seules les pages indexables y figurent : une fiche courte porte « noindex », elle n'y est pas ;
// - chaque adresse annonce ses autres langues (xhtml:link hreflang), comme les balises des pages,
//   mais seulement vers des versions indexables ;
// - lastmod : la date de l'import mensuel pour les pages faites des données du mois, sinon rien.
import { langues, type Langue } from "../i18n/langues.ts";
import { manques } from "./especes/manques.ts";
import { lienEspece } from "./liens.ts";

export const SITE = "https://nomenature.org";

/** Limite du protocole : 50 000 adresses par fichier. */
export const MAX_ADRESSES = 50_000;
/** Fiches par fichier : 2 adresses au plus chacune (français, anglais), bien sous la limite. */
export const FICHES_PAR_FICHIER = 10_000;

export const CHEMIN_INDEX = "/sitemap-index.xml";
export const CHEMIN_PAGES = "/sitemap-pages.xml";
/** Adresse publique d'une partie des fiches (n à partir de 1). */
export const cheminPartieEspeces = (n: number | string) => `/sitemap-especes-${n}.xml`;
/** Fichier du paquet de données qui la contient, écrit par tools/donnees/plan.ts. */
export const fichierPartieEspeces = (n: number | string) => `/donnees/plan/especes-${n}.xml`;
export const FICHIER_INDEX_PLAN = "/donnees/plan/index.json";

/** Résumé écrit avec les fichiers des fiches (/donnees/plan/index.json). */
export interface IndexPlan {
  parties: number;
  fiches: number;
  adresses: number;
  /** Date de l'import (AAAA-MM-JJ), si le paquet la donne. */
  date?: string;
}

/** Une page du plan : son adresse dans chaque langue où elle est indexable. */
export interface PagePlan {
  versions: Partial<Record<Langue, string>>;
  /** Adresse x-default, annoncée quand la page existe dans plusieurs langues. */
  parDefaut?: string;
  lastmod?: string;
}

export const absolue = (chemin: string) => new URL(chemin, SITE).href;

const echapper = (texte: string) =>
  texte.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** Date AAAA-MM-JJ d'une date ISO (sources.json, « construction »), ou undefined. */
export function dateDuPaquet(construction: string | undefined): string | undefined {
  return construction && /^\d{4}-\d{2}-\d{2}/.test(construction) ? construction.slice(0, 10) : undefined;
}

function blocUrl(adresse: string, page: PagePlan, alternatives: [string, string][]): string {
  const lignes = [`<url><loc>${echapper(absolue(adresse))}</loc>`];
  if (page.lastmod) lignes.push(`<lastmod>${page.lastmod}</lastmod>`);
  for (const [langue, autre] of alternatives) {
    lignes.push(`<xhtml:link rel="alternate" hreflang="${langue}" href="${echapper(absolue(autre))}"/>`);
  }
  lignes.push("</url>");
  return lignes.join("");
}

/** Nombre d'adresses (<url>) que donneront ces pages. */
export const nombreAdresses = (pages: PagePlan[]) => pages.reduce((n, p) => n + Object.keys(p.versions).length, 0);

/** Fichier de plan (urlset) : une entrée par version indexable de chaque page. */
export function xmlPlan(pages: PagePlan[]): string {
  if (nombreAdresses(pages) > MAX_ADRESSES) throw new Error(`Plan de plus de ${MAX_ADRESSES} adresses : le découper.`);
  const urls: string[] = [];
  for (const page of pages) {
    const versions = langues.filter((l) => page.versions[l]).map((l): [string, string] => [l, page.versions[l] ?? ""]);
    const alternatives = versions.length > 1 ? [...versions, ...(page.parDefaut ? [["x-default", page.parDefaut] as [string, string]] : [])] : [];
    for (const [, adresse] of versions) urls.push(blocUrl(adresse, page, alternatives));
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

/** Index des fichiers de plan (sitemapindex). */
export function xmlIndex(fichiers: { chemin: string; lastmod?: string | undefined }[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...fichiers.map((f) => `<sitemap><loc>${echapper(absolue(f.chemin))}</loc>${f.lastmod ? `<lastmod>${f.lastmod}</lastmod>` : ""}</sitemap>`),
    "</sitemapindex>",
    "",
  ].join("\n");
}

/** Langues dans lesquelles une fiche est complète, donc indexable (même règle que la page). */
export function languesIndexables(fiche: { nomFr: string; nomEn: string; photo: string; wikipediaFr: string; wikipediaEn: string }): Langue[] {
  const avecArticle = Boolean(fiche.wikipediaFr || fiche.wikipediaEn);
  return langues.filter((l) => manques(fiche, l, avecArticle).length === 0);
}

/** Page d'une fiche dans le plan ; x-default vers le français, comme la page. */
export function pageEspece(adresse: string, indexables: Langue[], lastmod?: string): PagePlan {
  const versions = Object.fromEntries(indexables.map((l) => [l, lienEspece(adresse, l)])) as Partial<Record<Langue, string>>;
  return { versions, ...(versions.fr ? { parDefaut: versions.fr } : {}), ...(lastmod ? { lastmod } : {}) };
}

/** robots.txt : le site de test interdit tout ; le vrai site ouvre tout et donne son plan. */
export function texteRobots(essai: boolean): string {
  return essai ? "User-agent: *\nDisallow: /\n" : `User-agent: *\nAllow: /\n\nSitemap: ${absolue(CHEMIN_INDEX)}\n`;
}
