// Fond OpenStreetMap d'« Autour de moi » côté serveur (QUE-53) : tuiles vectorielles d'OpenFreeMap
// lues par notre serveur, avec leur accord écrit du 14.12.2026 (peu de tuiles par carte, cache,
// agent nommé, crédit affiché). Le navigateur ne contacte jamais OpenFreeMap.
//
// - /fond/z/x/y.svg : l'image d'une tuile, gardée 30 jours dans le cache de Cloudflare et dans
//   celui du navigateur. Elle ne dépend que de la tuile, jamais du lieu demandé.
// - Les noms de lieux d'une tuile, gardés 30 jours dans le cache de Cloudflare, pour la page.
// Ce qui est gardé, ce sont des morceaux de carte (des tuiles d'environ 7 km de côté à 5 km de
// rayon), communs à tous les visiteurs : ni la position demandée ni le visiteur.
import { lireGeometries } from "../carte/mvt.ts";
import {
  CHAMPS_LIEUX,
  CHAMPS_TRAITS,
  COUCHES_LIEUX,
  COUCHES_TRAITS,
  filtreLieux,
  filtreTraits,
  lieuxDeLaTuile,
  svgDeLaTuile,
  type LieuTuile,
  type TuileFond,
} from "./fond.ts";

/** Description des tuiles d'OpenFreeMap (TileJSON) : l'adresse des tuiles change à chaque nouvelle version de la carte. */
const TILEJSON = "https://tiles.openfreemap.org/planet";
/** Agent nommé, avec un contact, comme convenu avec OpenFreeMap. */
export const AGENT_FOND = "NomenNature/1.4 (+https://nomenature.org; contact@nomenature.org)";
const UN_JOUR = 24 * 3600;
const TRENTE_JOURS = 30 * UN_JOUR;
/** Version des dessins gardés en cache : à changer quand le dessin ou les noms changent. */
const VERSION_DESSIN = "1";

function cacheCloudflare(): Cache | undefined {
  return typeof caches !== "undefined" && "default" in caches ? (caches as unknown as { default: Cache }).default : undefined;
}

async function demander(adresse: string, delai: number): Promise<Response | undefined> {
  try {
    const reponse = await fetch(adresse, { headers: { "User-Agent": AGENT_FOND }, signal: AbortSignal.timeout(delai) });
    return reponse.ok ? reponse : undefined;
  } catch {
    return undefined;
  }
}

/** Modèle d'adresse des tuiles (« …/{z}/{x}/{y}.pbf »), gardé un jour dans le cache. */
async function modeleDesTuiles(): Promise<string | undefined> {
  const cache = cacheCloudflare();
  const cle = `${TILEJSON}?nomen-nature=modele`;
  const connu = await cache?.match(cle);
  if (connu) return connu.text();
  const reponse = await demander(TILEJSON, 3000);
  if (!reponse) return undefined;
  try {
    const modele = ((await reponse.json()) as { tiles?: unknown[] }).tiles?.[0];
    if (typeof modele !== "string" || !modele.startsWith("https://tiles.openfreemap.org/")) return undefined;
    await cache?.put(cle, new Response(modele, { headers: { "Content-Type": "text/plain", "Cache-Control": `public, max-age=${UN_JOUR}` } }));
    return modele;
  } catch {
    return undefined;
  }
}

/** Octets d'une tuile vectorielle d'OpenFreeMap, ou rien. */
async function octetsDeLaTuile(t: Pick<TuileFond, "z" | "x" | "y">): Promise<Uint8Array | undefined> {
  const modele = await modeleDesTuiles();
  if (!modele) return undefined;
  const reponse = await demander(modele.replace("{z}", String(t.z)).replace("{x}", String(t.x)).replace("{y}", String(t.y)), 5000);
  return reponse ? new Uint8Array(await reponse.arrayBuffer()) : undefined;
}

/** Réponse de l'image d'une tuile (/fond/12/2117/1453.svg), depuis le cache si elle y est. */
export async function servirTuileFond(requete: Request, t: Pick<TuileFond, "z" | "x" | "y">): Promise<Response> {
  const cache = cacheCloudflare();
  const cle = new Request(`${new URL(requete.url).origin}/fond/${t.z}/${t.x}/${t.y}.svg?v=${VERSION_DESSIN}`, { method: "GET" });
  const connue = await cache?.match(cle);
  if (connue) return connue;
  const octets = await octetsDeLaTuile(t);
  let svg: string | undefined;
  try {
    svg = octets && svgDeLaTuile(lireGeometries(octets, COUCHES_TRAITS, filtreTraits(t.z), CHAMPS_TRAITS), t.z);
  } catch {
    svg = undefined;
  }
  if (!svg) {
    return new Response("Carte indisponible pour le moment", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": "60" },
    });
  }
  const reponse = new Response(svg, {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": `public, max-age=${TRENTE_JOURS}`, "X-Robots-Tag": "noindex" },
  });
  await cache?.put(cle, reponse.clone());
  return reponse;
}

/** Noms de lieux d'une tuile, gardés 30 jours dans le cache ; aucun si OpenFreeMap ne répond pas. */
async function lieuxDeLaTuileEnCache(t: TuileFond): Promise<LieuTuile[]> {
  const cache = cacheCloudflare();
  const cle = `${TILEJSON}/nomen-nature/lieux/v${VERSION_DESSIN}/${t.z}/${t.x}/${t.y}.json`;
  try {
    const connus = await cache?.match(cle);
    if (connus) return (await connus.json()) as LieuTuile[];
    const octets = await octetsDeLaTuile(t);
    if (!octets) return [];
    const lieux = lieuxDeLaTuile(lireGeometries(octets, COUCHES_LIEUX, filtreLieux(t.z), CHAMPS_LIEUX));
    await cache?.put(cle, new Response(JSON.stringify(lieux), { headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${TRENTE_JOURS}` } }));
    return lieux;
  } catch {
    return [];
  }
}

/** Noms de lieux des tuiles d'une carte. */
export async function lieuxDuFond(tuiles: TuileFond[]): Promise<{ tuile: TuileFond; lieux: LieuTuile[] }[]> {
  return Promise.all(tuiles.map(async (tuile) => ({ tuile, lieux: await lieuxDeLaTuileEnCache(tuile) })));
}
