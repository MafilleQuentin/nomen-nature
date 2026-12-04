// Plan du site et robots.txt (lot 10, QUE-43), avec le paquet de données d'exemple : XML valide,
// adresses qui répondent, aucune fiche « noindex », liens vers l'autre langue.
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/** Adresses <loc> d'un fichier de plan, après avoir vérifié avec le navigateur que le XML est valide. */
async function lireXml(page: Page, request: APIRequestContext, chemin: string) {
  const reponse = await request.get(chemin);
  expect(reponse.status(), chemin).toBe(200);
  expect(reponse.headers()["content-type"]).toContain("application/xml");
  const xml = await reponse.text();
  return page.evaluate((texte) => {
    const doc = new DOMParser().parseFromString(texte, "application/xml");
    return {
      erreur: doc.getElementsByTagName("parsererror").length > 0,
      racine: doc.documentElement.localName,
      locs: [...doc.getElementsByTagName("loc")].map((e) => e.textContent ?? ""),
      alternatives: [...doc.getElementsByTagNameNS("http://www.w3.org/1999/xhtml", "link")].map((e) => `${e.getAttribute("hreflang")} ${e.getAttribute("href")}`),
    };
  }, xml);
}

const chemin = (adresse: string) => new URL(adresse).pathname;

test("robots.txt donne le plan du site", async ({ request }) => {
  const texte = await (await request.get("/robots.txt")).text();
  expect(texte).toContain("Allow: /");
  expect(texte).toContain("Sitemap: https://nomenature.org/sitemap-index.xml");
});

test("l'index renvoie vers les pages et les fiches", async ({ page, request }) => {
  const index = await lireXml(page, request, "/sitemap-index.xml");
  expect(index.erreur).toBe(false);
  expect(index.racine).toBe("sitemapindex");
  expect(index.locs).toEqual(["https://nomenature.org/sitemap-pages.xml", "https://nomenature.org/sitemap-especes-1.xml"]);
});

test("chaque page fixe, continent et groupe du plan répond", async ({ page, request }) => {
  const plan = await lireXml(page, request, "/sitemap-pages.xml");
  expect(plan.erreur).toBe(false);
  expect(plan.racine).toBe("urlset");
  expect(plan.locs).toContain("https://nomenature.org/fr/pays/suisse");
  expect(plan.alternatives).toContain("x-default https://nomenature.org/");
  // Toutes les adresses sauf les pays (environ 500) : le paquet d'exemple n'a les listes que de la
  // Suisse et de la France, les seuls pays essayés.
  const pays = plan.locs.filter((l) => /\/(pays|country)\//.test(l));
  const avecListes = ["/fr/pays/suisse", "/en/country/switzerland", "/fr/pays/france", "/en/country/france"].map((c) => `https://nomenature.org${c}`);
  expect(pays).toEqual(expect.arrayContaining(avecListes));
  const aEssayer = [...plan.locs.filter((l) => !pays.includes(l)), ...avecListes];
  for (const adresse of aEssayer) {
    const reponse = await request.get(chemin(adresse), { maxRedirects: 0 });
    expect(reponse.status(), adresse).toBe(200);
  }
});

test("les fiches du plan sont indexables, et seulement dans leurs langues", async ({ page, request }) => {
  const plan = await lireXml(page, request, "/sitemap-especes-1.xml");
  expect(plan.erreur).toBe(false);
  // Agrile bleuâtre : complète en français, sans nom anglais (courte, « noindex ») en anglais.
  expect(plan.locs).toEqual([
    "https://nomenature.org/fr/espece/agrilus-cyanescens",
    "https://nomenature.org/fr/espece/quercus-robur",
    "https://nomenature.org/en/species/quercus-robur",
  ]);
  expect(plan.alternatives).toContain("en https://nomenature.org/en/species/quercus-robur");
  expect(plan.alternatives.some((a) => a.includes("agrilus"))).toBe(false);
  for (const adresse of plan.locs) {
    await page.goto(chemin(adresse));
    await expect(page.locator('meta[name="robots"]'), adresse).toHaveCount(0);
  }
});

test("une partie qui n'existe pas : 404", async ({ request }) => {
  for (const c of ["/sitemap-especes-2.xml", "/sitemap-especes-0.xml", "/sitemap-especes-abc.xml"]) {
    expect((await request.get(c)).status(), c).toBe(404);
  }
});
