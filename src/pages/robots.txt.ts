// robots.txt : le site de test (construit avec --mode essai) interdit tout aux moteurs de
// recherche ; le vrai site leur ouvre tout et donne l'adresse de son plan (QUE-43, src/lib/plan.ts).
import type { APIRoute } from "astro";
import { texteRobots } from "../lib/plan";

export const GET: APIRoute = () =>
  new Response(texteRobots(import.meta.env.MODE === "essai"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
