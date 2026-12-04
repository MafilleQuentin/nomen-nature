// Réponse HTTP d'un fichier du plan du site (QUE-43) : XML, gardé une heure par le navigateur et
// par Cloudflare (le plan change une fois par mois, avec l'import).
export function reponseXml(corps: string | ReadableStream<Uint8Array>): Response {
  return new Response(corps, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
