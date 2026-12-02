// « Identifier une plante » (lot 9, QUE-38 à QUE-40) : choix de la photo, avec et sans JavaScript,
// issue de l'identification et page des résultats. En local sans clé Pl@ntNet, le serveur donne des
// réponses d'essai choisies par le nom de la photo (src/lib/identifier/plantnet.ts, reponseEssai).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Image PNG de 2 × 2 pixels.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGMwWhBltCCKAUIBACA+BLHXav4MAAAAAElFTkSuQmCC", "base64");

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("formulaire classique : photo, partie de la plante, « Identifier »", async ({ page }) => {
    const reponse = await page.goto("/fr/identifier");
    expect(reponse?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Identifier une plante");
    await expect(page.getByRole("heading", { name: "Pour un bon résultat" })).toBeVisible();
    await expect(page.getByText("Ta photo est envoyée à Pl@ntNet uniquement pour l'identification, puis effacée.")).toBeVisible();
    await expect(page.getByRole("radio", { name: "Je ne sais pas" })).toBeChecked();
    await page.locator("#photo-galerie").setInputFiles({ name: "feuille.png", mimeType: "image/png", buffer: PNG });
    await page.getByRole("radio", { name: "Feuille" }).check();
    const envoi = page.waitForResponse((r) => r.request().method() === "POST");
    await page.getByRole("button", { name: "Identifier" }).click();
    // Le corps d'un envoi de fichiers n'est pas lisible par Playwright : les champs reçus sont vérifiés côté serveur (tests unitaires).
    const r = await envoi;
    expect(r.headers()["cache-control"]).toBe("no-store");
    expect(r.headers()["referrer-policy"]).toBe("no-referrer");
    await expect(page.getByRole("heading", { name: "C'est probablement…" })).toBeVisible();
    const premiere = page.getByRole("listitem").filter({ hasText: "Chêne pédonculé" });
    await expect(premiere).toContainText("87 % de confiance");
    await expect(premiere.getByRole("link")).toHaveAttribute("href", "/fr/espece/quercus-robur");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    // « Ta photo », la partie choisie, le bouton vers la fiche (le seul bouton ambre) et la mention de Pl@ntNet.
    await expect(page.locator('.photo__cadre img[src^="data:image/png;base64,"]')).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Feuille" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".bouton--principal:visible")).toHaveCount(1);
    await expect(page.locator(".bouton--principal:visible")).toHaveAttribute("href", "/fr/espece/quercus-robur");
    await expect(page.getByText("Identification : Pl@ntNet · service gratuit, limité à 500 identifications par jour")).toBeVisible();
    // Une autre partie : nouvelle identification avec la même photo.
    await page.getByRole("button", { name: "Fleur" }).click();
    await expect(page.getByRole("button", { name: "Fleur" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: "C'est probablement…" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Changer de photo" })).toHaveAttribute("href", "/fr/identifier");
  });

  test("un fichier qui n'est pas une image est refusé par le serveur", async ({ page }) => {
    await page.goto("/fr/identifier");
    await page.locator("#photo-galerie").setInputFiles({ name: "notes.png", mimeType: "image/png", buffer: Buffer.from("bonjour") });
    await page.getByRole("button", { name: "Identifier" }).click();
    await expect(page.getByRole("heading", { name: "Photo refusée" })).toBeVisible();
    await expect(page.getByText("Seules les photos JPEG et PNG sont acceptées.")).toBeVisible();
  });

  for (const [fichier, titre, texte] of [
    ["inconnue.png", "On n'a pas reconnu cette plante", "Essaie avec une photo plus nette"],
    ["panne.png", "Pl@ntNet ne répond pas", "Réessaie dans quelques minutes."],
    ["limite.png", "Reviens demain !", "Tu as déjà fait 20 identifications aujourd'hui"],
    ["quota.png", "Reviens demain !", "presque toutes les plantes du jour"],
  ] as const) {
    test(`état « ${titre} » (${fichier})`, async ({ page }) => {
      await page.goto("/fr/identifier");
      await page.locator("#photo-galerie").setInputFiles({ name: fichier, mimeType: "image/png", buffer: PNG });
      await page.getByRole("button", { name: "Identifier" }).click();
      await expect(page.getByRole("heading", { name: titre })).toBeVisible();
      await expect(page.getByText(texte)).toBeVisible();
      if (titre === "Reviens demain !") {
        // Plus de formulaire : « Explorer les plantes » mène aux fleurs.
        await expect(page.getByRole("link", { name: "Explorer les plantes" })).toHaveAttribute("href", "/fr/groupe/fleurs");
        await expect(page.locator("#photo-galerie")).toHaveCount(0);
      } else {
        await expect(page.locator("#photo-galerie")).toBeAttached();
      }
    });
  }

  test("le bouton « Identifier une plante » de l'accueil et du menu", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator(".entete").getByRole("link", { name: "Identify a plant" })).toHaveAttribute("href", "/en/identify");
    await page.goto("/en/identify");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Identify a plant");
  });
});

/** Envoie une photo d'essai depuis la page de départ (avec JavaScript : réduite puis envoyée). */
async function identifierUnePhoto(page: Page, nom = "feuille.png") {
  await page.goto("/fr/identifier");
  await page.locator("#photo-galerie").setInputFiles({ name: nom, mimeType: "image/png", buffer: PNG });
}

test.describe("avec JavaScript", () => {
  test("résultats : ajouter une photo garde la première, avec sa partie", async ({ page }) => {
    await identifierUnePhoto(page);
    await expect(page.getByRole("heading", { name: "C'est probablement…" })).toBeVisible();
    await page.getByRole("button", { name: "Écorce" }).click();
    await expect(page.getByRole("button", { name: "Écorce" })).toHaveAttribute("aria-pressed", "true");
    await page.locator("#ajout-galerie").setInputFiles({ name: "fleur.png", mimeType: "image/png", buffer: PNG });
    // « Tes photos » (sur ordinateur seulement, comme la maquette).
    await expect(page.locator(".photo__titre")).toHaveText("Tes photos");
    await expect(page.getByRole("img", { name: "Photo envoyée 2" })).toBeVisible();
    // Deux parties différentes : aucune puce n'est active.
    await expect(page.locator('.parties button[aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('.depot--ajout input[name="partie"]')).toHaveCount(2);
  });

  test("sans connexion au moment de l'envoi : « Pas de connexion », puis « Réessayer »", async ({ page, context }) => {
    await page.goto("/fr/identifier");
    await context.setOffline(true);
    await page.locator("#photo-galerie").setInputFiles({ name: "feuille.png", mimeType: "image/png", buffer: PNG });
    const dialogue = page.getByRole("alertdialog", { name: "Pas de connexion" });
    await expect(dialogue).toBeVisible();
    await expect(dialogue).toContainText("Nomen a besoin d'Internet pour identifier ta plante.");
    await context.setOffline(false);
    await dialogue.getByRole("button", { name: "Réessayer" }).click();
    await expect(page.getByRole("heading", { name: "C'est probablement…" })).toBeVisible();
  });

  test("page des résultats : aucune violation axe", async ({ page }) => {
    await identifierUnePhoto(page);
    await expect(page.getByRole("heading", { name: "C'est probablement…" })).toBeVisible();
    const resultat = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(resultat.violations.map((v) => `${v.id} : ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });

  test("la photo choisie est réduite en JPEG puis envoyée tout de suite", async ({ page }) => {
    // Le corps d'un envoi de fichiers n'est pas lisible par Playwright : on note ce que le formulaire envoie.
    await page.addInitScript(() => {
      const envoyer = HTMLFormElement.prototype.submit;
      HTMLFormElement.prototype.submit = function () {
        const donnees = new FormData(this);
        (window as unknown as { envoye: unknown }).envoye = {
          photos: donnees.getAll("photo").map((f) => [(f as File).name, (f as File).type]),
          parties: donnees.getAll("partie"),
        };
        sessionStorage.setItem("envoye", JSON.stringify((window as unknown as { envoye: unknown }).envoye));
        envoyer.call(this);
      };
    });
    await page.goto("/fr/identifier");
    await expect(page.getByRole("button", { name: "Identifier" })).toBeHidden();
    await page.locator("#photo-galerie").setInputFiles({ name: "feuille.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByRole("heading", { name: "C'est probablement…" })).toBeVisible();
    expect(JSON.parse((await page.evaluate(() => sessionStorage.getItem("envoye"))) ?? "{}")).toEqual({
      photos: [["feuille.jpg", "image/jpeg"]],
      parties: ["auto"],
    });
  });

  test("un fichier qui n'est pas une image est refusé avec un message", async ({ page }) => {
    await page.goto("/fr/identifier");
    await page.locator("#photo-galerie").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("bonjour") });
    await expect(page.getByRole("status")).toHaveText("« notes.txt » n'est pas une image : choisis une photo JPEG ou PNG.");
    await expect(page).toHaveURL(/\/fr\/identifier$/);
  });
});
