// « Identifier une plante » (lot 9, QUE-38 et QUE-39) : choix de la photo, avec et sans JavaScript, et
// issue de l'identification. En local sans clé Pl@ntNet, le serveur donne des réponses d'essai
// choisies par le nom de la photo (src/lib/identifier/plantnet.ts, reponseEssai).
import { expect, test } from "@playwright/test";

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
    await expect(page.getByRole("listitem").filter({ hasText: "Chêne pédonculé" })).toContainText("87 % de confiance");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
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

test.describe("avec JavaScript", () => {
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
