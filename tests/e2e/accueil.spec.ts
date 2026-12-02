// Page d'accueil (lot 7, QUE-34), avec les données d'exemple.
import { expect, test } from "@playwright/test";

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("titre, recherche, carte, espèces menacées et groupes", async ({ page }) => {
    const reponse = await page.goto("/fr");
    expect(reponse?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Apprends à nommer le vivant qui t'entoure");
    await expect(page.getByRole("search").first()).toBeAttached();
    await expect(page.getByRole("group", { name: "Carte du monde : choisis un continent" })).toBeVisible();
    // Menacées : dans le lieu de la connexion, ou le monde si elle ne dit rien.
    const menacees = page.getByRole("region", { name: /^Menacées/ });
    await expect(
      menacees
        .getByRole("link")
        .filter({ hasText: /CR|EN|VU/ })
        .first(),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Voir toutes les espèces menacées|Tout voir/ })).toHaveAttribute("href", /^\/fr\/especes-menacees/);
    // Les 13 groupes mènent à leur liste.
    const groupes = page.getByRole("region", { name: "Explorer par groupe" }).getByRole("link");
    await expect(groupes).toHaveCount(13);
    await expect(groupes.first()).toHaveAttribute("href", "/fr/groupe/mammiferes");
    // Un seul bouton ambre : « Autour de moi » (lot 8) ; « Identifier une plante » (lot 9) en secondaire.
    await expect(page.locator(".bouton--principal")).toHaveCount(1);
    await expect(page.locator(".bouton--principal")).toHaveAttribute("href", "/fr/autour-de-moi");
    await expect(page.locator(".entete").getByRole("link", { name: "Identifier une plante" })).toHaveAttribute("href", "/fr/identifier");
  });

  test("« changer » : choisir un pays sans cookie ni JavaScript", async ({ page }) => {
    await page.goto("/fr");
    await page.getByText("changer", { exact: true }).click();
    await page.getByLabel("Choisir un pays").selectOption("fr");
    await page.getByRole("button", { name: "Voir" }).click();
    await expect(page).toHaveURL(/\/fr\?pays=fr$/);
    await expect(page.getByRole("heading", { level: 2, name: "Espèces menacées · France" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Voir toutes les espèces menacées|Tout voir/ })).toHaveAttribute("href", "/fr/especes-menacees?lieu=FR");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    expect((await page.context().cookies()).length).toBe(0);
  });

  test("en anglais", async ({ page }) => {
    await page.goto("/en?pays=ch");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn to name the living world around you");
    await expect(page.getByRole("heading", { level: 2, name: "Threatened species · Switzerland" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Explore by group" }).getByRole("link").nth(1)).toHaveAttribute("href", "/en/group/birds");
  });
});
