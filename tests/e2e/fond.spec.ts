// Fond de courbes de niveau des pages (maquette) : la règle de chaque vue doit l'emporter sur celle
// de Base, quel que soit l'ordre des feuilles de style (il manquait sur la page 404 et la recherche,
// corrigé le 04.12.2026 ; avant, sur l'accueil et « Autour de moi »).
import { expect, test } from "@playwright/test";

const pages = [
  "/fr",
  "/fr/autour-de-moi",
  "/fr/identifier",
  "/fr/confidentialite",
  "/fr/espece/quercus-robur",
  "/fr/pays/suisse",
  "/fr/groupe/oiseaux",
  "/fr/especes-menacees",
  "/fr/recherche?q=chene",
  "/fr/page-qui-n-existe-pas",
];

for (const adresse of pages) {
  test(`fond de courbes de niveau : ${adresse}`, async ({ page }) => {
    await page.goto(adresse);
    const fond = await page.evaluate(() => getComputedStyle(document.body).backgroundImage);
    expect(fond).toMatch(/courbes-(telephone|ordinateur)/);
  });
}
