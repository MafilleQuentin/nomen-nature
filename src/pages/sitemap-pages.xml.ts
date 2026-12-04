// Plan des pages hors fiches (lot 10, QUE-43) : accueil, continents, groupes, pays… (src/lib/plan-pages.ts).
import type { APIRoute } from "astro";
import { lireJson, paysDesListes } from "../lib/carte/serveur";
import { dateDuPaquet, xmlPlan } from "../lib/plan";
import { pagesDuSite } from "../lib/plan-pages";
import { reponseXml } from "../lib/plan-reponse";

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const [pays, sources] = await Promise.all([paysDesListes(url), lireJson<{ construction?: string }>("/donnees/sources.json", url)]);
  return reponseXml(xmlPlan(pagesDuSite(pays ?? [], dateDuPaquet(sources?.construction))));
};
