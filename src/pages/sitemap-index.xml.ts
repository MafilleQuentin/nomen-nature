// Index du plan du site (lot 10, QUE-43) : les pages (/sitemap-pages.xml) et les parties des
// fiches bien documentées (/sitemap-especes-<n>.xml), dont le nombre vient du paquet de données.
import type { APIRoute } from "astro";
import { lireJson } from "../lib/carte/serveur";
import { CHEMIN_PAGES, cheminPartieEspeces, dateDuPaquet, FICHIER_INDEX_PLAN, xmlIndex, type IndexPlan } from "../lib/plan";
import { reponseXml } from "../lib/plan-reponse";

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const [plan, sources] = await Promise.all([
    lireJson<IndexPlan>(FICHIER_INDEX_PLAN, url),
    lireJson<{ construction?: string }>("/donnees/sources.json", url),
  ]);
  const parties = Array.from({ length: plan?.parties ?? 0 }, (_, i) => ({ chemin: cheminPartieEspeces(i + 1), lastmod: plan?.date }));
  return reponseXml(xmlIndex([{ chemin: CHEMIN_PAGES, lastmod: dateDuPaquet(sources?.construction) }, ...parties]));
};
