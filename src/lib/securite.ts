// En-têtes de sécurité de toutes les réponses (lot 10, QUE-45). Les pages et fichiers servis tels
// quels par Cloudflare (pages pré-rendues, images, scripts) les reçoivent par public/_headers ;
// les réponses du serveur, par l'intergiciel (src/middleware.ts). Les deux listes doivent rester
// identiques : tests/unit/securite.test.ts le vérifie.
//
// - HSTS : le navigateur n'essaie plus jamais HTTP pendant un an (la redirection vers HTTPS de
//   Cloudflare ne protège que la première visite) ; pas de « preload », réversible.
// - nosniff : un fichier n'est jamais interprété autrement que son type déclaré.
// - Referrer-Policy « same-origin » : les autres sites ne savent pas de quelle page on vient (les
//   pages avec un lieu ou une photo envoient déjà « no-referrer », gardé tel quel).
// - Permissions-Policy : caméra et position seulement pour nos pages (Identifier, Autour de moi),
//   micro, paiement et USB pour personne.
// - CSP minimale : le site ne s'affiche dans le cadre d'aucun autre site, formulaires envoyés
//   seulement à notre serveur, pas de plugin. Pas de liste de scripts autorisés : Astro écrit des
//   scripts dans les pages, et la liste serait à refaire à chaque changement.
export const EN_TETES_SECURITE: Readonly<Record<string, string>> = {
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Permissions-Policy": "camera=(self), geolocation=(self), microphone=(), payment=(), usb=()",
  "Content-Security-Policy": "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
};

/** Ajoute les en-têtes de sécurité qui manquent (une page peut déjà avoir sa propre Referrer-Policy). */
export function ajouterEnTetesSecurite(entetes: Headers): void {
  for (const [nom, valeur] of Object.entries(EN_TETES_SECURITE)) if (!entetes.has(nom)) entetes.set(nom, valeur);
}

/** Même réponse avec les en-têtes de sécurité (copiée si ses en-têtes ne se modifient pas). */
export function avecEnTetesSecurite(reponse: Response): Response {
  try {
    ajouterEnTetesSecurite(reponse.headers);
    return reponse;
  } catch {
    const entetes = new Headers(reponse.headers);
    ajouterEnTetesSecurite(entetes);
    return new Response(reponse.body, { status: reponse.status, statusText: reponse.statusText, headers: entetes });
  }
}
