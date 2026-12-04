// Comportements du serveur hors site de test (construction normale, ENVIRONNEMENT « local »).
import { expect, test } from "@playwright/test";

test("l'erreur volontaire n'existe que sur le site de test", async ({ request }) => {
  const reponse = await request.get("/essai-erreur");
  expect(reponse.status()).toBe(404);
});

test("robots.txt ouvre le site aux moteurs de recherche", async ({ request }) => {
  const reponse = await request.get("/robots.txt");
  expect(reponse.status()).toBe(200);
  expect(await reponse.text()).toBe("User-agent: *\nAllow: /\n\nSitemap: https://nomenature.org/sitemap-index.xml\n");
});

test("les pages publiques ne sont pas marquées « noindex »", async ({ request }) => {
  for (const chemin of ["/fr", "/en"]) {
    expect(await (await request.get(chemin)).text(), chemin).not.toContain('content="noindex"');
  }
});

test("en-têtes de sécurité sur les pages pré-rendues, celles du serveur et la page 404 (QUE-45)", async ({ request }) => {
  for (const adresse of ["/fr/confidentialite", "/fr", "/fr/espece/quercus-robur", "/fr/page-qui-n-existe-pas", "/favicon.svg"]) {
    const reponse = await request.get(adresse);
    const entetes = reponse.headers();
    expect(entetes["strict-transport-security"], adresse).toBe("max-age=31536000; includeSubDomains");
    expect(entetes["x-content-type-options"], adresse).toBe("nosniff");
    expect(entetes["content-security-policy"], adresse).toContain("frame-ancestors 'none'");
    expect(entetes["permissions-policy"], adresse).toContain("geolocation=(self)");
  }
  // Une page avec un lieu garde sa politique plus stricte.
  const autour = await request.get("/fr/autour-de-moi?lat=46.95&lon=7.45");
  expect(autour.headers()["referrer-policy"]).toBe("no-referrer");
  expect((await request.get("/fr/a-propos")).headers()["referrer-policy"]).toBe("same-origin");
});
