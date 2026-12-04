// Pages de texte (lot 10, QUE-42) : à propos, sources et crédits, confidentialité, mentions
// légales, en français et en anglais ; liens du pied de page, « Sur cette page », adresse de
// contact, plus de bandeau « texte provisoire » (textes relus, QUE-45). L'accessibilité est contrôlée dans accessibilite.spec.ts.
import { expect, test } from "@playwright/test";

const pages = [
  { fr: "/fr/a-propos", en: "/en/about", titre: "Apprendre à nommer le vivant", title: "Learning to name living things", pied: ["À propos", "About"] as const },
  { fr: "/fr/sources-et-credits", en: "/en/sources-and-credits", titre: "D'où viennent les informations", title: "Where the information comes from", pied: ["Sources et crédits", "Sources and credits"] as const },
  { fr: "/fr/confidentialite", en: "/en/privacy", titre: "Ta vie privée, simplement", title: "Your privacy, simply", pied: ["Confidentialité", "Privacy"] as const },
  { fr: "/fr/mentions-legales", en: "/en/legal-notice", titre: "Qui publie Nomen", title: "Who publishes Nomen", pied: ["Mentions légales", "Legal notice"] as const },
];

for (const p of pages) {
  test(`${p.fr} et ${p.en} : en ligne, reliées entre elles et depuis le pied de page`, async ({ page }) => {
    await page.goto("/fr");
    await page.getByRole("contentinfo").getByRole("link", { name: p.pied[0], exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${p.fr}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.titre);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByText("Texte provisoire", { exact: false })).toHaveCount(0);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", `https://nomenature.org${p.en}`);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);

    await page.goto(p.en);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(p.title);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("contentinfo").getByRole("link", { name: p.pied[1], exact: true })).toHaveAttribute("href", p.en);
  });
}

test("« Sur cette page » mène à chaque section (ordinateur)", async ({ page, isMobile }) => {
  await page.goto("/fr/confidentialite");
  const sommaire = page.getByRole("navigation", { name: "Sur cette page" });
  if (isMobile) {
    await expect(sommaire).toBeHidden();
    return;
  }
  const liens = sommaire.getByRole("link");
  await expect(liens).toHaveCount(9);
  await liens.filter({ hasText: "Tes droits" }).click();
  await expect(page).toHaveURL(/#droits$/);
  await expect(page.getByRole("heading", { name: "Tes droits" })).toBeInViewport();
});

test("l'adresse de contact est un lien mailto, l'éditeur et son canton sont indiqués", async ({ page }) => {
  await page.goto("/fr/mentions-legales");
  await expect(page.getByText("Quentin Mafille, canton de Berne, Suisse")).toBeVisible();
  await expect(page.getByRole("region", { name: "Éditeur" }).getByRole("link", { name: "contact@nomenature.org" })).toHaveAttribute("href", "mailto:contact@nomenature.org");
  await page.goto("/en/about");
  await expect(page.getByRole("link", { name: "contact@nomenature.org" })).toHaveAttribute("href", "mailto:contact@nomenature.org");
});

test("les liens vers d'autres sites s'ouvrent dans un nouvel onglet et l'annoncent", async ({ page }) => {
  await page.goto("/fr/mentions-legales");
  const github = page.getByRole("link", { name: "GitHub (nouvel onglet)" });
  await expect(github).toHaveAttribute("target", "_blank");
  await expect(github).toHaveAttribute("rel", "noopener noreferrer");
  await expect(page.getByRole("link", { name: "Sources et crédits", exact: true }).first()).not.toHaveAttribute("target", "_blank");
});

test("sources et crédits sans données du mois : un texte d'attente, sans erreur", async ({ page }) => {
  // Le paquet d'exemple des tests n'a pas de sources.json.
  const reponse = await page.goto("/en/sources-and-credits");
  expect(reponse?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Citations and DOIs" })).toBeVisible();
  await expect(page.getByText("The citations of this month's data, with their DOIs, are shown here after each update.")).toBeVisible();
});
