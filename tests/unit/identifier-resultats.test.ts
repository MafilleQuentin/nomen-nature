// « Identifier une plante », résultats (lot 9, QUE-40) : photos renvoyées dans la page (base64) et
// renvoyées au serveur pour une nouvelle identification (cloudflare:workers doublé, vitest.config.ts).
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { deBase64, enBase64, MAX_RENVOI, SEUIL_INCERTAIN } from "../../src/lib/identifier/plantnet.ts";
import { identifier } from "../../src/lib/identifier/serveur.ts";

const environnement = env as Record<string, unknown>;
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 250, 128]);

describe("photos renvoyées dans la page", () => {
  it("base64 aller et retour, même pour une grande photo", () => {
    expect(deBase64(enBase64(JPEG))).toEqual(JPEG);
    const grande = new Uint8Array(300_000).map((_, i) => i % 256);
    expect(deBase64(enBase64(grande))).toEqual(grande);
    expect(deBase64("pas du base64 !")).toBeUndefined();
  });

  it("une photo réduite peut faire l'aller-retour ; le conseil apparaît sous 50 %", () => {
    expect(MAX_RENVOI).toBeGreaterThan(400 * 1024);
    expect(SEUIL_INCERTAIN).toBe(0.5);
  });
});

describe("nouvelle identification depuis la page des résultats", () => {
  beforeEach(() => {
    for (const cle of Object.keys(environnement)) delete environnement[cle];
    environnement["ENVIRONNEMENT"] = "local";
  });

  const envoi = (champs: [string, string | Blob, string?][]) => {
    const donnees = new FormData();
    for (const [nom, valeur, fichier] of champs) {
      if (typeof valeur === "string") donnees.append(nom, valeur);
      else donnees.append(nom, valeur, fichier);
    }
    return new Request("http://localhost/fr/identifier", { method: "POST", body: donnees });
  };

  it("les photos gardées (base64) passent avant la nouvelle, chacune avec sa partie", async () => {
    const resultat = await identifier(
      envoi([
        ["photo_gardee", enBase64(JPEG)],
        ["photo_gardee_nom", "feuille.jpg"],
        ["partie", "leaf"],
        ["photo", new Blob([JPEG], { type: "image/jpeg" }), "fleur.jpg"],
        ["partie", "auto"],
      ]),
      "fr",
    );
    expect(resultat.etat).toBe("resultats");
    if (resultat.etat !== "resultats") throw new Error("résultats attendus");
    expect(resultat.photos.map((p) => [p.nom, p.partie, p.octets.length])).toEqual([
      ["feuille.jpg", "leaf", JPEG.length],
      ["fleur.jpg", "auto", JPEG.length],
    ]);
  });

  it("une puce de partie s'applique à toutes les photos gardées", async () => {
    const resultat = await identifier(
      envoi([
        ["photo_gardee", enBase64(JPEG)],
        ["photo_gardee_nom", "a.jpg"],
        ["photo_gardee", enBase64(JPEG)],
        ["photo_gardee_nom", "b.jpg"],
        ["partie", "bark"],
      ]),
      "fr",
    );
    if (resultat.etat !== "resultats") throw new Error("résultats attendus");
    expect(resultat.photos.map((p) => p.partie)).toEqual(["bark", "bark"]);
  });

  it("une photo gardée qui n'est pas une image est refusée", async () => {
    expect(await identifier(envoi([["photo_gardee", enBase64(new TextEncoder().encode("bonjour"))]]), "fr")).toEqual({ etat: "invalide", erreur: "format" });
    expect(await identifier(envoi([["photo_gardee", "%%%"]]), "fr")).toEqual({ etat: "invalide", erreur: "aucune" });
  });
});
