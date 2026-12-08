// Fiche espèce (lot 4, QUE-22), sur les données d'exemple (tests/fixtures/donnees, installées par
// `npm run donnees:installer -- --exemple`) ou sur le paquet complet en local. Le résumé
// Wikipédia n'est pas vérifié : il dépend du réseau, et la fiche s'affiche sans lui.
import { expect, test } from "@playwright/test";

test("fiche du chêne pédonculé en français", async ({ page }) => {
  const reponse = await page.goto("/fr/espece/quercus-robur");
  expect(reponse?.status()).toBe(200);
  await expect(page).toHaveTitle("Chêne pédonculé — Nomen Nature");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chêne pédonculé");
  await expect(page.getByText("Quercus robur", { exact: true })).toBeVisible();
  await expect(page.getByText("LC · Préoccupation mineure").first()).toBeVisible();
  await expect(page.getByText("EN · English oak")).toBeVisible();
  await expect(page.getByText("Le savais-tu ?", { exact: true })).toBeVisible();
  await expect(page.getByText("Cette espèce peut vivre jusqu'à 929 ans.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Où le trouver ?" })).toBeVisible();
  await expect(page.getByText("Europe", { exact: true })).toBeVisible();
  const proches = page.getByRole("region", { name: "Espèces proches" }).getByRole("link");
  await expect(proches).toHaveCount(4);
  await expect(proches.first()).toHaveAttribute("href", /^\/fr\/espece\/quercus-/);
});

test("fiche du chêne pédonculé en anglais, avec les liens vers l'autre langue", async ({ page }) => {
  await page.goto("/en/species/quercus-robur");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("English oak");
  await expect(page.getByText("FR · Chêne pédonculé")).toBeVisible();
  await expect(page.getByText("Did you know?", { exact: true })).toBeVisible();
  await expect(page.getByText("This species can live up to 929 years.")).toBeVisible();
  await expect(page.locator('link[rel="alternate"][hreflang="fr"]')).toHaveAttribute("href", "https://nomenature.org/fr/espece/quercus-robur");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://nomenature.org/en/species/quercus-robur");
});

test("fiche courte : nom latin en titre, ce qui manque, lien vers GBIF (QUE-23)", async ({ page }) => {
  await page.goto("/fr/espece/agrilus-obscuricollis");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Agrilus obscuricollis");
  await expect(page).toHaveTitle("Agrilus obscuricollis — Nomen Nature");
  await expect(page.getByText("NE · Non évaluée").first()).toBeVisible();
  await expect(page.getByText("Pas encore de nom français")).toBeVisible();
  await expect(page.getByText("Fiche courte")).toBeVisible();
  // La photo vient d'iNaturalist quand il en a une (réseau) : seul le début de la phrase est sûr.
  await expect(page.getByText(/encore peu documentée dans les bases ouvertes : pas de nom français(, pas de description| ni de description)/)).toBeVisible();
  // Lien vers un autre site : nouvel onglet annoncé, sans transmettre la page d'origine (QUE-46).
  const gbif = page.getByRole("link", { name: "Voir l'espèce sur GBIF (nouvel onglet)" });
  await expect(gbif).toHaveAttribute("href", /^https:\/\/www\.gbif\.org\/species\//);
  await expect(gbif).toHaveAttribute("target", "_blank");
  await expect(gbif).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.getByText("aire connue")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Du même genre ou de la même famille" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Où l'a-t-on observé ?" })).toBeVisible();
});

test("fiche courte en anglais : seul le nom anglais manque", async ({ page }) => {
  await page.goto("/en/species/agrilus-cyanescens");
  await expect(page.getByText("No English name yet")).toBeVisible();
  await expect(page.getByText("FR · Agrile bleuâtre")).toBeVisible();
  await expect(page.getByText("This species is still poorly documented in open databases: no English name.")).toBeVisible();
});

test("une fiche complète n'a pas l'encadré « Fiche courte »", async ({ page }) => {
  await page.goto("/fr/espece/quercus-robur");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Chêne pédonculé");
  await expect(page.getByText("Fiche courte")).toHaveCount(0);
});

test("l'aire principale mène à la page du continent, où l'on choisit un pays (04.12.2026)", async ({ page }) => {
  await page.goto("/fr/espece/quercus-robur");
  const aire = page.locator(".statistique", { hasText: "aire principale" }).getByRole("link");
  await expect(aire).toHaveAttribute("href", /^\/fr\/continent\/[a-z-]+$/);
  await aire.click();
  await expect(page).toHaveURL(/\/fr\/continent\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("/en/species/quercus-robur");
  await expect(page.locator(".statistique", { hasText: "main range" }).getByRole("link")).toHaveAttribute("href", /^\/en\/continent\/[a-z-]+$/);

  await page.goto("/fr/espece/agrilus-obscuricollis");
  await expect(page.locator(".statistique", { hasText: "aire connue" }).getByRole("link")).toHaveAttribute("href", /^\/fr\/continent\/[a-z-]+$/);
});

test("une espèce inconnue donne la page introuvable, code 404", async ({ request, page }) => {
  expect((await request.get("/fr/espece/quercus-inexistant")).status()).toBe(404);
  expect((await request.get("/en/species/pas-une-espece")).status()).toBe(404);
  await page.goto("/fr/espece/quercus-inexistant");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce sentier ne mène nulle part");
});

test("une adresse avec des majuscules redirige vers l'adresse en minuscules", async ({ request }) => {
  const reponse = await request.get("/fr/espece/Quercus-Robur", { maxRedirects: 0 });
  expect(reponse.status()).toBe(301);
  expect(reponse.headers()["location"]).toBe("/fr/espece/quercus-robur");
});

test("le relais de photos refuse ce qui n'est pas une photo connue (QUE-24)", async ({ request }) => {
  for (const chemin of [
    "/photos/commons/123/Quercus_robur.jpg",
    "/photos/commons/500/..%2F..%2Fetc.txt",
    "/photos/inaturalist/abc/medium.jpeg",
    "/photos/inaturalist/12/original.jpeg",
    "/photos/inaturalist/12/medium.exe",
  ]) {
    expect((await request.get(chemin)).status(), chemin).toBe(404);
  }
});

// Ce test interroge Commons (auteur et licence) : il dépend du réseau.
test("la photo du chêne est servie par notre serveur, avec son crédit (QUE-24)", async ({ page }) => {
  await page.goto("/fr/espece/quercus-robur");
  const photo = page.getByRole("img", { name: "Chêne pédonculé (Quercus robur)" });
  await expect(photo).toHaveAttribute("src", /^\/photos\/commons\/500\//);
  const credit = page.locator("figcaption");
  await expect(credit).toContainText(/Photo( 1 sur \d)? :/);
  await expect(credit.getByRole("link", { name: "Wikimedia Commons" })).toHaveAttribute("href", /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
});

// La galerie vient de GBIF (réseau) : des photos d'observations d'iNaturalist, sous licence libre.
test.describe("galerie de photos sur la fiche (QUE-48)", () => {
  test("une vignette affiche sa photo et son crédit ; flèches au clavier", async ({ page }) => {
    const grandes: string[] = [];
    page.on("request", (r) => {
      if (/\/photos\/inaturalist\/\d+\/(medium|large)\./.test(r.url())) grandes.push(r.url());
    });
    await page.goto("/fr/espece/quercus-robur");
    const vignettes = page.getByRole("group", { name: "Photos de l'espèce" }).getByRole("button");
    await expect(vignettes.first()).toBeVisible();
    const total = await vignettes.count();
    expect(total).toBeGreaterThanOrEqual(2);
    expect(total).toBeLessThanOrEqual(6);
    await expect(vignettes.first()).toHaveAttribute("aria-pressed", "true");
    // Les vignettes arrivent après la page : chacune finit par avoir son image.
    await expect(vignettes.locator("img[data-galerie-vignette]")).toHaveCount(0);
    await expect(vignettes.last().locator("img")).toHaveAttribute("src", /^\/photos\//);
    // Le crédit affiché : les autres sont dans la page, cachés.
    const credit = page.locator("figcaption [data-galerie-credit]:visible");
    await expect(credit).toHaveCount(1);
    await expect(credit).toContainText(`Photo 1 sur ${total} :`);
    // Seule la première photo est chargée d'avance (ici celle de Commons).
    expect(grandes).toEqual([]);

    await vignettes.nth(1).click();
    await expect(vignettes.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(vignettes.first()).toHaveAttribute("aria-pressed", "false");
    await expect(credit).toContainText(`Photo 2 sur ${total} :`);
    const photo = page.getByRole("img", { name: `Chêne pédonculé (Quercus robur), photo 2 sur ${total}` });
    await expect(photo).toBeVisible();
    await expect(photo).toHaveJSProperty("complete", true);
    expect(await photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    expect(grandes.length).toBeGreaterThan(0);

    await page.keyboard.press("ArrowRight");
    await expect(vignettes.nth(2)).toBeFocused();
    await expect(vignettes.nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(credit).toContainText(`Photo 3 sur ${total} :`);
    await page.keyboard.press("Home");
    await expect(vignettes.first()).toBeFocused();
    await expect(credit).toContainText(`Photo 1 sur ${total} :`);
  });

  test("sans JavaScript, la fiche garde sa seule photo, sans vignettes", async ({ browser }) => {
    const contexte = await browser.newContext({ javaScriptEnabled: false });
    const page = await contexte.newPage();
    await page.goto("/fr/espece/quercus-robur");
    await expect(page.getByRole("img", { name: /^Chêne pédonculé \(Quercus robur\)/ })).toBeVisible();
    await expect(page.getByRole("group", { name: "Photos de l'espèce" })).toBeHidden();
    await contexte.close();
  });
});

// Les points viennent des tuiles de GBIF (réseau) : s'il ne répond pas, la carte le dit.
test("carte de répartition dessinée par le serveur, sans JavaScript (QUE-25)", async ({ page }) => {
  await page.goto("/fr/espece/quercus-robur");
  await expect(page.getByRole("heading", { name: "Où le trouver ?" })).toBeVisible();
  const carte = page.getByRole("img", { name: "Carte du monde des observations de Chêne pédonculé enregistrées dans GBIF" });
  await expect(carte).toBeVisible();
  const points = await carte.locator("circle").count();
  if (points === 0) await expect(page.getByText("Carte indisponible pour le moment")).toBeVisible();
  else await expect(page.getByText("Observation (GBIF)")).toBeVisible();
  await page.goto("/fr/espece/agrilus-obscuricollis");
  await expect(page.getByRole("heading", { name: "Où l'a-t-on observé ?" })).toBeVisible();
});

test("référencement : description, aperçu des partages, fiches courtes non indexées (QUE-26)", async ({ page }) => {
  await page.goto("/fr/espece/quercus-robur");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /préoccupation mineure sur la Liste rouge de l'UICN/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Chêne pédonculé — Nomen Nature");
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://nomenature.org/fr/espece/quercus-robur");
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await page.goto("/fr/espece/agrilus-obscuricollis");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
});

test("cache : les fiches passent par le cache, jamais une page introuvable (QUE-26)", async ({ request }) => {
  const fiche = await request.get("/fr/espece/quercus-robur");
  expect(fiche.headers()["x-cache-fiche"]).toMatch(/^(HIT|MISS)$/);
  expect(fiche.headers()["cache-control"]).toBe("public, max-age=300");
  expect(fiche.headers()["x-nomen-peut-cacher"]).toBeUndefined();
  for (let i = 0; i < 2; i++) {
    const introuvable = await request.get("/fr/espece/quercus-inexistant");
    expect(introuvable.status()).toBe(404);
    expect(introuvable.headers()["x-cache-fiche"]).toBe("MISS");
  }
});

