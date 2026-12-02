// « Identifier une plante » (lot 9, QUE-38) : choix de la photo, avec et sans JavaScript. L'appel à
// Pl@ntNet arrive avec QUE-39 : un envoi affiche pour l'instant « Bientôt disponible ».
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
    // Le corps d'un envoi de fichiers n'est pas lisible par Playwright : les champs reçus seront vérifiés côté serveur (QUE-39).
    const r = await envoi;
    expect(r.headers()["cache-control"]).toBe("no-store");
    await expect(page.getByRole("heading", { name: "Bientôt disponible" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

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
    await expect(page.getByRole("heading", { name: "Bientôt disponible" })).toBeVisible();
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
