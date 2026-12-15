// « Autour de moi » (lot 8, QUE-35), avec les données d'exemple (villes de plus de 100 000
// habitants : Genève, Paris, Londres…). Position simulée par Playwright ; refus : aucune permission.
import { expect, test } from "@playwright/test";

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("la demande propose de choisir un lieu sur la carte ; le bouton de position reste caché", async ({ page }) => {
    const reponse = await page.goto("/fr/autour-de-moi");
    expect(reponse?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Voir ce qui vit autour de toi");
    await expect(page.getByRole("button", { name: "Partager ma position" })).toBeHidden();
    await page.getByRole("link", { name: "Choisir un lieu sur la carte" }).click();
    await expect(page).toHaveURL(/\/fr\/autour-de-moi\?carte$/);
    // Au clavier : le centre de la zone de l'Europe tombe en mer (pas de clic possible là).
    await page.getByRole("link", { name: "Europe", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/fr\/autour-de-moi\?carte=europe$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Choisis un lieu · Europe");
    // Sans souris (ni JavaScript), un pays mène à son centre.
    await page.getByRole("link", { name: "Chercher autour du centre de ce pays : Suisse" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/fr\/autour-de-moi\?lat=46\.\d\d&lon=7\.\d\d$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Autour de toi");
  });

  test("recherche d'une ville par un autre nom (Genf), puis le lieu nommé, sans cache ni « referrer »", async ({ page }) => {
    await page.goto("/fr/autour-de-moi?carte");
    await page.getByRole("searchbox", { name: "Chercher une ville" }).fill("Genf");
    await page.getByRole("button", { name: "Chercher" }).click();
    await expect(page).toHaveURL(/\?ville=Genf$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Villes trouvées");
    const reponse = page.waitForResponse((r) => r.url().includes("lat="));
    await page.getByRole("link", { name: /^Genève/ }).click();
    const entetes = (await reponse).headers();
    expect(entetes["cache-control"]).toBe("no-store");
    expect(entetes["referrer-policy"]).toBe("no-referrer");
    await expect(page).toHaveURL(/\?lat=46\.20&lon=6\.15$/);
    await expect(page.getByText("46.20°N · 6.15°E — Genève")).toBeVisible();
    await expect(page.getByText("Ta position n'est utilisée que pour cette recherche. Elle n'est jamais enregistrée.")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByRole("link", { name: "Changer de lieu" })).toHaveAttribute("href", "/fr/autour-de-moi");
  });

  test("une position trop précise est arrondie à deux décimales ; une position impossible n'existe pas", async ({ page }) => {
    await page.goto("/en/near-me?lat=48.85661&lon=2.35222");
    await expect(page).toHaveURL(/\/en\/near-me\?lat=48\.86&lon=2\.35$/);
    await expect(page.getByText("48.86°N · 2.35°E — Paris")).toBeVisible();
    expect((await page.goto("/fr/autour-de-moi?lat=95&lon=2"))?.status()).toBe(404);
  });

  test("aucune ville trouvée : le choix sur la carte devient l'action principale", async ({ page }) => {
    await page.goto("/fr/autour-de-moi?ville=zzzz");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aucune ville trouvée");
    await expect(page.getByRole("link", { name: "Choisir sur la carte" })).toHaveClass(/bouton--principal/);
  });

  test("le choix de la langue garde le lieu", async ({ page }) => {
    await page.goto("/fr/autour-de-moi?lat=46.20&lon=6.15");
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/en\/near-me\?lat=46\.20&lon=6\.15$/);
  });

  test("le bouton « Autour de moi » de l'accueil", async ({ page }) => {
    await page.goto("/fr");
    await expect(page.getByRole("link", { name: "Autour de moi" }).first()).toHaveAttribute("href", "/fr/autour-de-moi");
  });
});

test.describe("avec JavaScript", () => {
  test("« Partager ma position » : la position arrondie part dans l'adresse", async ({ page, context }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({ latitude: 46.20441, longitude: 6.14321 });
    await page.goto("/fr/autour-de-moi");
    await page.getByRole("button", { name: "Partager ma position" }).click();
    await expect(page).toHaveURL(/\/fr\/autour-de-moi\?lat=46\.20&lon=6\.14$/);
    await expect(page.getByText("46.20°N · 6.14°E — Genève")).toBeVisible();
  });

  test("refus : « Position non partagée », avec la carte et la recherche d'une ville", async ({ page }) => {
    await page.goto("/en/near-me");
    await page.getByRole("button", { name: "Share my location" }).click();
    const titre = page.getByRole("heading", { level: 1, name: "Location not shared" });
    await expect(titre).toBeVisible();
    await expect(titre).toBeFocused();
    await expect(page.getByRole("heading", { name: "See what lives around you" })).toBeHidden();
    await expect(page.getByRole("link", { name: "Choose on the map" })).toBeVisible();
    await page.getByRole("searchbox", { name: "Search for a town" }).fill("london");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("link", { name: /^London/ }).first()).toBeVisible();
  });

  test("un clic sur la carte d'un continent donne le point", async ({ page }) => {
    await page.goto("/fr/autour-de-moi?carte=europe");
    const carte = page.locator(".choix-lieu svg");
    const boite = (await carte.boundingBox())!;
    await page.mouse.click(boite.x + boite.width * 0.3, boite.y + boite.height * 0.6);
    await expect(page).toHaveURL(/\/fr\/autour-de-moi\?lat=\d+\.\d\d&lon=-?\d+\.\d\d$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Autour de toi");
  });
});

// Espèces proches (QUE-36) : elles viennent de GBIF (réseau) et des listes d'exemple (5 espèces
// par groupe en Suisse) ; si GBIF ne répond pas, la page le dit.
test.describe("espèces proches, sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("rayon, carte locale et liste, ou message si GBIF ne répond pas", async ({ page }) => {
    await page.goto("/fr/autour-de-moi?lat=46.20&lon=6.15");
    const indisponible = page.getByRole("heading", { name: "Observations indisponibles" });
    const titre = page.getByRole("heading", { level: 2, name: /espèces? (observées? )?près de toi/ });
    await expect(indisponible.or(titre)).toBeVisible({ timeout: 15000 });
    if (await indisponible.isVisible()) return;
    await expect(page.getByRole("img", { name: /^Carte des observations à moins de (5|25|100) km de Genève$/ })).toBeVisible();
    // Fond OpenStreetMap (QUE-53) : tuiles servies par notre serveur, crédit sur la carte.
    await expect(page.getByRole("link", { name: "© contributeurs d'OpenStreetMap" })).toBeVisible();
    const tuile = await page.locator(".carte-locale image").first().getAttribute("href");
    expect(tuile).toMatch(/^\/fond\/\d+\/\d+\/\d+\.svg$/);
    const image = await page.request.get(tuile!);
    expect([200, 503]).toContain(image.status()); // 503 si OpenFreeMap ne répond pas
    if (image.ok()) expect(image.headers()["content-type"]).toContain("image/svg+xml");
    expect((await page.request.get("/fond/3/1/1.svg")).status()).toBe(404);
    const rayons = page.getByRole("list", { name: "Rayon" }).getByRole("link");
    await expect(rayons).toHaveText(["5 km", "25 km", "100 km"]);
    await expect(rayons.nth(1)).toHaveAttribute("href", "/fr/autour-de-moi?lat=46.20&lon=6.15&rayon=25");
    await expect(page.getByText("Observations : GBIF · les espèces les plus observées autour apparaissent en premier")).toBeVisible();
    const especes = page.getByRole("list", { name: "Espèces" }).getByRole("link");
    if ((await especes.count()) > 0) {
      await expect(especes.first()).toContainText(/\d observations?/);
      await expect(especes.first()).toHaveAttribute("href", /^\/fr\/espece\//);
    } else {
      await expect(page.getByRole("heading", { name: "Aucune observation" })).toBeVisible();
    }
  });

  test("un rayon choisi dans l'adresse n'est pas élargi", async ({ page }) => {
    await page.goto("/en/near-me?lat=46.20&lon=6.15&rayon=100");
    const indisponible = page.getByRole("heading", { name: "Observations unavailable" });
    const rayon = page.getByRole("list", { name: "Radius" }).getByRole("link", { name: "100 km" });
    await expect(indisponible.or(rayon)).toBeVisible({ timeout: 15000 });
    if (await indisponible.isVisible()) return;
    await expect(rayon).toHaveAttribute("aria-current", "true");
    await expect(page.getByText(/radius widened/)).toHaveCount(0);
  });
});
