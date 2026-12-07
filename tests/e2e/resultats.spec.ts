// Page de résultats de la recherche (lot 5, QUE-28), sur les données d'exemple (petit index :
// chêne pédonculé, deux agriles). Rendue par le serveur : tout doit marcher sans JavaScript.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function sansViolationAxe(page: Page) {
  const resultat = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const resume = resultat.violations.map((v) => `${v.id} : ${v.help}\n  ${v.nodes.map((n) => n.target.join(" ")).join("\n  ")}`);
  expect(resume, resume.join("\n\n")).toEqual([]);
}

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("le formulaire de la barre mène aux résultats, liens vers les fiches", async ({ page }) => {
    await page.goto("/fr/page-inconnue");
    const champ = page.getByRole("searchbox", { name: "Chercher une espèce" }).filter({ visible: true });
    await champ.fill("agrilus");
    await champ.press("Enter");
    await expect(page).toHaveURL(/\/fr\/recherche\?q=agrilus$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("2 espèces pour « agrilus »");
    const liste = page.getByRole("list", { name: "Espèces trouvées" });
    await expect(liste.getByRole("link")).toHaveCount(2);
    await expect(liste.getByRole("link").first()).toContainText("Agrile bleuâtre");
    await expect(liste.getByRole("link").first()).toContainText("Insectes · 5 366 observations");
    // Le texte cherché est remis dans les deux barres (grande et compacte, une seule visible).
    const champs = page.locator('input[name="q"]');
    await expect(champs).toHaveCount(2);
    for (const champ of await champs.all()) await expect(champ).toHaveValue("agrilus");
  });

  test("les filtres sont des liens : statut, puis retour à toutes les espèces", async ({ page }) => {
    await page.goto("/fr/recherche?q=agrilus");
    const filtres = page.getByRole("navigation", { name: "Filtres" });
    await expect(filtres.getByRole("link", { name: "Tous" })).toHaveAttribute("aria-current", "true");
    await expect(filtres.getByRole("link", { name: "Insectes" })).toBeVisible();
    await filtres.getByRole("link", { name: "Menacées seulement" }).click();
    await expect(page).toHaveURL(/statut=menacees/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aucune espèce pour « agrilus » avec ces filtres");
    await page.getByRole("link", { name: "Retirer les filtres" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("2 espèces pour « agrilus »");
  });

  test("un groupe choisi garde le statut, et l'inverse", async ({ page }) => {
    await page.goto("/fr/recherche?q=agrilus&groupe=insectes");
    const filtres = page.getByRole("navigation", { name: "Filtres" });
    await expect(filtres.getByRole("link", { name: "Insectes" })).toHaveAttribute("aria-current", "true");
    await expect(filtres.getByRole("link", { name: "Menacées seulement" })).toHaveAttribute("href", "/fr/recherche?q=agrilus&groupe=insectes&statut=menacees");
  });

  test("filtre « Où » : un pays, un continent, puis Monde", async ({ page }) => {
    // L'agrile bleuâtre a été observé aux États-Unis, l'autre agrile non (données d'exemple).
    await page.goto("/fr/recherche?q=agrilus&lieu=US");
    const filtres = page.getByRole("navigation", { name: "Filtres" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("1 espèce pour « agrilus »");
    await expect(filtres.getByRole("link", { name: "États-Unis" })).toHaveAttribute("aria-current", "true");
    await expect(page.getByRole("list", { name: "Espèces trouvées" }).getByRole("link")).toContainText("Agrile bleuâtre");
    await page.goto("/fr/recherche?q=agrilus&lieu=NORTH_AMERICA&groupe=insectes");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("1 espèce pour « agrilus »");
    await filtres.getByRole("link", { name: "Monde" }).click();
    await expect(page).toHaveURL(/\/fr\/recherche\?q=agrilus&groupe=insectes$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("2 espèces pour « agrilus »");
  });

  test("aucune espèce : message et bouton « Explorer par groupe »", async ({ page }) => {
    await page.goto("/fr/recherche?q=xqzwvk");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aucune espèce trouvée");
    await expect(page.getByText("Rien pour « xqzwvk ».")).toBeVisible();
    await expect(page.getByRole("link", { name: "Explorer par groupe" })).toHaveAttribute("href", "/fr");
  });

  test("texte trop court : conseil, sans recherche", async ({ page }) => {
    await page.goto("/fr/recherche?q=ch");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chercher une espèce");
    await expect(page.getByText("Écris au moins 3 lettres")).toBeVisible();
  });

  test("en anglais, avec le changement de langue qui garde la recherche", async ({ page }) => {
    await page.goto("/en/search?q=pedunculate%20oak");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("1 species for “pedunculate oak”");
    await expect(page.getByRole("link", { name: /English oak/ })).toHaveAttribute("href", "/en/species/quercus-robur");
    await expect(page.locator('link[rel="alternate"][hreflang="fr"]')).toHaveAttribute("href", /\/fr\/recherche\?q=pedunculate\+oak$/);
  });
});

test("la page n'est jamais indexée et reste 5 minutes dans le navigateur seulement", async ({ page }) => {
  const reponse = await page.goto("/fr/recherche?q=chene");
  expect(reponse?.status()).toBe(200);
  // « private » : les puces du filtre « Où » dépendent du pays du visiteur.
  expect(reponse?.headers()["cache-control"]).toBe("private, max-age=300");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("résultats et filtres : aucune violation axe", async ({ page }) => {
  await page.goto("/fr/recherche?q=agrilus");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await sansViolationAxe(page);
});

test("aucune espèce : aucune violation axe", async ({ page }) => {
  await page.goto("/fr/recherche?q=xqzwvk");
  await sansViolationAxe(page);
});

// Photo des espèces dans la liste (QUE-47). Auteur et licence viennent de Commons : ces tests
// dépendent du réseau. Dans l'index d'exemple, l'agrile bleuâtre a une photo, l'autre agrile non.
test.describe("photo des espèces dans la liste (QUE-47)", () => {
  test("ordinateur : aperçu chargé au survol seulement, fermé par Échap", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "ordinateur", "L'aperçu au survol n'existe que sur ordinateur.");
    const photos: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/photos/commons/")) photos.push(new URL(r.url()).pathname);
    });
    await page.goto("/fr/recherche?q=agrilus");
    const liste = page.getByRole("list", { name: "Espèces trouvées" });
    const ligne = liste.getByRole("link").filter({ hasText: "Agrile bleuâtre" });
    const apercu = ligne.locator(".apercu");
    await expect(apercu).toBeHidden();
    await expect(ligne.locator(".vignette")).toBeHidden();
    expect(photos, "aucune photo chargée avant le survol").toEqual([]);

    await ligne.hover();
    await expect(apercu).toBeVisible();
    await expect(apercu.locator("img")).toHaveAttribute("src", /^\/photos\/commons\/250\//);
    await expect(apercu).toContainText("Photo :");
    await page.keyboard.press("Escape");
    await expect(apercu).toBeHidden();

    await expect(liste.getByRole("link").filter({ hasText: "Agrilus obscuricollis" }).locator(".apercu")).toHaveCount(0);
  });

  test("téléphone : petite photo et crédit dans la ligne, courbes sans photo", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "telephone", "La petite photo n'est affichée que sur téléphone.");
    await page.goto("/fr/recherche?q=agrilus");
    const liste = page.getByRole("list", { name: "Espèces trouvées" });
    const ligne = liste.getByRole("link").filter({ hasText: "Agrile bleuâtre" });
    const photo = ligne.locator(".vignette img.photo");
    await expect(photo).toBeVisible();
    await expect(photo).toHaveAttribute("src", /^\/photos\/commons\/120\//);
    await expect(ligne.locator(".credit-ligne")).toContainText("Photo :");
    await expect(ligne.locator(".apercu")).toBeHidden();

    const sansPhoto = liste.getByRole("link").filter({ hasText: "Agrilus obscuricollis" });
    await expect(sansPhoto.locator(".vignette img.photo")).toHaveCount(0);
    await expect(sansPhoto.locator(".vignette img")).toBeVisible();
  });
});
