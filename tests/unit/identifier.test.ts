// « Identifier une plante » (lot 9, QUE-38) : règles des photos partagées par le navigateur et le serveur.
import { describe, expect, it } from "vitest";
import { dimensionsReduites, estImage, estPartie, MAX_PHOTOS, PARTIES } from "../../src/lib/identifier/photos.ts";

describe("photos d'une identification", () => {
  it("réduit le petit côté à 1 280 px, sans jamais agrandir", () => {
    expect(dimensionsReduites(4000, 3000)).toEqual([1707, 1280]);
    expect(dimensionsReduites(3000, 4000)).toEqual([1280, 1707]);
    expect(dimensionsReduites(800, 600)).toEqual([800, 600]);
    expect(dimensionsReduites(1, 1)).toEqual([1, 1]);
  });

  it("reconnaît une image par son type ou son extension (HEIC compris)", () => {
    expect(estImage("image/jpeg", "a.jpg")).toBe(true);
    expect(estImage("", "IMG_0001.HEIC")).toBe(true);
    expect(estImage("text/plain", "notes.txt")).toBe(false);
  });

  it("parties de la plante de Pl@ntNet, « je ne sais pas » d'abord ; 5 photos au plus", () => {
    expect(PARTIES[0]).toBe("auto");
    expect(estPartie("leaf")).toBe(true);
    expect(estPartie("racine")).toBe(false);
    expect(MAX_PHOTOS).toBe(5);
  });
});
