// Image d'une tuile du fond OpenStreetMap d'« Autour de moi » (QUE-53), dessinée par notre serveur
// à partir des tuiles d'OpenFreeMap : /fond/12/2117/1453.svg
import type { APIRoute } from "astro";
import { lireTuileFond } from "../../../../lib/autour/fond";
import { servirTuileFond } from "../../../../lib/autour/fond-serveur";

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  const tuile = lireTuileFond(params["z"], params["x"], params["y"]);
  if (!tuile) {
    return new Response("Tuile introuvable", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
  }
  return servirTuileFond(request, tuile);
};
