// Logo, favicon, icônes et image d'aperçu (lot 10, QUE-41).
import { expect, test } from "@playwright/test";

test("le logo mène à l'accueil et porte un nom accessible", async ({ page }) => {
  await page.goto("/fr/recherche?q=chene");
  const logo = page.getByRole("link", { name: "Nomen Nature, accueil" }).first();
  await expect(logo).toBeVisible();
  await expect(logo).toHaveAttribute("href", "/fr");
  await expect(logo.locator("svg")).toHaveAttribute("aria-hidden", "true");
});

test("favicon, icônes et manifeste sont servis", async ({ page, request }) => {
  await page.goto("/fr");
  const adresses = [
    await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute("href"),
    await page.locator('link[rel="icon"][sizes="32x32"]').getAttribute("href"),
    await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"),
    await page.locator('link[rel="manifest"]').getAttribute("href"),
  ];
  for (const adresse of adresses) {
    expect(adresse).toBeTruthy();
    expect((await request.get(adresse ?? "")).status(), adresse ?? "").toBe(200);
  }
  const manifeste = (await (await request.get("/site.webmanifest")).json()) as { icons: { src: string }[] };
  for (const icone of manifeste.icons) expect((await request.get(icone.src)).status(), icone.src).toBe(200);
});

test("une page sans photo partage l'image générique du logo", async ({ page, request }) => {
  await page.goto("/en/search?q=oak");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(image).toMatch(/\/og-nomen\.png$/);
  await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute("content", "1200");
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", /Nomen Nature logo/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  expect((await request.get("/og-nomen.png")).status()).toBe(200);
});
