// Une partie du plan des fiches bien documentées (lot 10, QUE-43) : fichier écrit à l'avance par
// l'outil des données (/donnees/plan/especes-<n>.xml, tools/donnees/plan.ts) et renvoyé tel quel.
// Le Worker ne fait que le transmettre : le construire ici dépasserait les 10 ms de calcul de
// l'offre gratuite de Cloudflare.
import type { APIRoute } from "astro";
import { lireFichierDuSite } from "../lib/especes/serveur";
import { fichierPartieEspeces } from "../lib/plan";
import { reponseXml } from "../lib/plan-reponse";

export const prerender = false;

export const GET: APIRoute = async ({ params, url }) => {
  const n = params["n"] ?? "";
  const fichier = /^[1-9]\d{0,3}$/.test(n) ? await lireFichierDuSite(fichierPartieEspeces(n), url) : undefined;
  if (!fichier?.ok || !fichier.body) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return reponseXml(fichier.body);
};
