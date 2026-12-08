// Calque « Diversité » de la carte d'un continent (08.12.2026) : paliers fixes d'espèces recensées.
import { describe, expect, it } from "vitest";
import { BORNES_PALIERS, bornesDuPalier, palier } from "../../src/lib/carte/diversite.ts";

describe("paliers du calque diversité", () => {
  it("range un pays dans l'un des 5 paliers fixes", () => {
    expect(palier(40)).toBe(1);
    expect(palier(1999)).toBe(1);
    expect(palier(2000)).toBe(2);
    expect(palier(4999)).toBe(2);
    expect(palier(5000)).toBe(3);
    expect(palier(14999)).toBe(3);
    expect(palier(15000)).toBe(4);
    expect(palier(28195)).toBe(4);
    expect(palier(40000)).toBe(5);
    expect(palier(165700)).toBe(5);
  });

  it("aucun palier sans espèce recensée", () => {
    expect(palier(0)).toBeUndefined();
    expect(palier(undefined)).toBeUndefined();
  });

  it("donne les bornes de chaque palier pour la légende", () => {
    expect(bornesDuPalier(1)).toEqual([0, 2000]);
    expect(bornesDuPalier(3)).toEqual([5000, 15000]);
    expect(bornesDuPalier(5)).toEqual([40000, undefined]);
    expect(BORNES_PALIERS).toHaveLength(4);
  });
});
