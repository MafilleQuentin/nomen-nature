// Fond OpenStreetMap d'« Autour de moi » (QUE-53) : lecture des tuiles d'OpenFreeMap (sur une tuile
// fabriquée ici), dessin SVG d'une tuile, noms des lieux, Web Mercator, tuiles de la carte.
import { describe, expect, it } from "vitest";
import {
  adresseTuileFond,
  CHAMPS_LIEUX,
  CHAMPS_TRAITS,
  COUCHES_LIEUX,
  COUCHES_TRAITS,
  filtreLieux,
  filtreTraits,
  lieuxDeLaTuile,
  lireTuileFond,
  mercator,
  nomsSurCarte,
  simplifier,
  svgDeLaTuile,
  trace,
  tuilesDuFond,
  unitesParKm,
  zoomDuFond,
} from "../../src/lib/autour/fond.ts";
import { lireGeometries } from "../../src/lib/carte/mvt.ts";

// --- Petit encodeur protobuf, juste pour fabriquer une tuile de test ---
const varint = (n: number): number[] => {
  const octets: number[] = [];
  while (n >= 0x80) {
    octets.push((n % 0x80) | 0x80);
    n = Math.floor(n / 0x80);
  }
  octets.push(n);
  return octets;
};
const cle = (champ: number, type: number) => varint(champ * 8 + type);
const longueur = (champ: number, contenu: number[]) => [...cle(champ, 2), ...varint(contenu.length), ...contenu];
const texte = (champ: number, s: string) => longueur(champ, [...new TextEncoder().encode(s)]);
const zigzag = (n: number) => (n >= 0 ? n * 2 : -n * 2 - 1);
const commande = (id: number, nombre: number) => id + nombre * 8;

type Valeur = string | number;

/** Couche d'une tuile : chaque objet a ses propriétés, son type (1 point, 2 ligne, 3 surface) et ses parties. */
function couche(nom: string, objets: { p: Record<string, Valeur>; type: 1 | 2 | 3; parties: [number, number][][] }[]): number[] {
  const cles: string[] = [];
  const valeurs: Valeur[] = [];
  const index = <T>(liste: T[], v: T) => (liste.includes(v) ? liste.indexOf(v) : liste.push(v) - 1);
  const corps = objets.map(({ p, type, parties: morceaux }) => {
    const etiquettes = Object.entries(p).flatMap(([k, v]) => [index(cles, k), index(valeurs, v)]);
    const geometrie: number[] = [];
    let x = 0;
    let y = 0;
    for (const sommets of morceaux) {
      sommets.forEach(([sx, sy], i) => {
        if (i === 0) geometrie.push(commande(1, 1));
        if (i === 1) geometrie.push(commande(2, sommets.length - 1));
        geometrie.push(zigzag(sx - x), zigzag(sy - y));
        x = sx;
        y = sy;
      });
      if (type === 3) geometrie.push(commande(7, 1));
    }
    return longueur(2, [...longueur(2, etiquettes.flatMap(varint)), ...cle(3, 0), ...varint(type), ...longueur(4, geometrie.flatMap(varint))]);
  });
  return longueur(3, [
    ...cle(15, 0),
    ...varint(2),
    ...texte(1, nom),
    ...corps.flat(),
    ...cles.flatMap((k) => texte(3, k)),
    ...valeurs.flatMap((v) => longueur(4, typeof v === "string" ? texte(1, v) : [...cle(5, 0), ...varint(v)])),
    ...cle(5, 0),
    ...varint(4096),
  ]);
}

function tuile(): Uint8Array {
  return new Uint8Array([
    ...couche("water", [{ p: { class: "lake" }, type: 3, parties: [[[2000, 0], [4096, 0], [4096, 2000], [2000, 2000]]] }]),
    ...couche("transportation", [
      { p: { class: "motorway" }, type: 2, parties: [[[0, 3000], [4096, 3000]]] },
      { p: { class: "minor" }, type: 2, parties: [[[0, 3500], [4096, 3600]]] },
      { p: { class: "primary", brunnel: "tunnel" }, type: 2, parties: [[[0, 100], [4096, 100]]] },
      { p: { class: "path" }, type: 2, parties: [[[100, 100], [100, 4000]]] },
    ]),
    ...couche("landcover", [{ p: { class: "wood" }, type: 3, parties: [[[0, 0], [1000, 0], [1000, 1000], [0, 1000]]] }]),
    ...couche("place", [
      { p: { class: "city", name: "Genève", "name:fr": "Genève", "name:en": "Geneva", "name:de": "Genf", rank: 4 }, type: 1, parties: [[[2048, 2048]]] },
      { p: { class: "village", name: "Anières", rank: 12 }, type: 1, parties: [[[3000, 1000]]] },
      { p: { class: "hamlet", name: "Hameau", rank: 20 }, type: 1, parties: [[[500, 500]]] },
      { p: { class: "village", name: "Dehors", rank: 12 }, type: 1, parties: [[[5000, 1000]]] },
    ]),
    ...couche("water_name", [{ p: { class: "lake", name: "Lac Léman", "name:fr": "Le Léman", "name:en": "Lake Geneva" }, type: 2, parties: [[[2500, 500], [3500, 500]]] }]),
  ]);
}

describe("lecture des tuiles d'OpenFreeMap", () => {
  it("seulement les couches, objets et propriétés demandés", () => {
    const couches = lireGeometries(tuile(), COUCHES_TRAITS, filtreTraits(12), CHAMPS_TRAITS);
    expect(couches.map((c) => c.nom)).toEqual(["water", "transportation", "landcover"]);
    const routes = couches.find((c) => c.nom === "transportation")!;
    // Le tunnel est sauté ; le chemin est gardé au niveau 12.
    expect(routes.objets.map((o) => o.proprietes["class"])).toEqual(["motorway", "minor", "path"]);
    expect(lireGeometries(tuile(), COUCHES_TRAITS, filtreTraits(11), CHAMPS_TRAITS).find((c) => c.nom === "transportation")!.objets).toHaveLength(2);
    // Les noms ne sont pas lus avec les traits.
    expect(Object.keys(routes.objets[0]!.proprietes)).toEqual(["class"]);
  });

  it("une géométrie en plusieurs parties (un MoveTo par partie)", () => {
    const [eau] = lireGeometries(
      new Uint8Array(couche("water", [{ p: { class: "lake" }, type: 3, parties: [[[0, 0], [10, 0], [10, 10]], [[20, 20], [30, 20], [30, 30]]] }])),
      COUCHES_TRAITS,
    );
    expect(eau!.objets[0]!.parties).toEqual([[0, 0, 10, 0, 10, 10], [20, 20, 30, 20, 30, 30]]);
  });
});

describe("dessin d'une tuile", () => {
  it("simplifie les lignes sans bouger leurs extrémités", () => {
    const ligne = [0, 0, 1, 0.1, 2, 0, 3, 0.1, 4, 0];
    expect(simplifier(ligne, 0.5)).toEqual([0, 0, 4, 0]);
    expect(simplifier(ligne, 0.01)).toEqual(ligne);
    expect(simplifier([0, 0, 5, 5], 1)).toEqual([0, 0, 5, 5]);
  });

  it("trace relatif en pixels, rien hors de la tuile", () => {
    expect(trace([0, 0, 4096, 0], 256 / 4096, false)).toBe("M0 0l256 0");
    expect(trace([0, 0, 1000, 0, 1000, 1000], 256 / 4096, true)).toMatch(/^M0 0l\d+ 0 0 \d+z$/i);
    expect(trace([5000, 0, 6000, 100], 256 / 4096, false)).toBe("");
    expect(trace([0, 5000, 100, 6000], 256 / 4096, false)).toBe("");
  });

  it("une image SVG autonome, couleurs de la maquette, traits d'épaisseur fixe à l'écran", () => {
    const svg = svgDeLaTuile(lireGeometries(tuile(), COUCHES_TRAITS, filtreTraits(12), CHAMPS_TRAITS), 12);
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 256 256" width="256" height="256">/);
    expect(svg).toContain('fill="#1a4434"'); // forêt
    expect(svg).toContain('fill="#0a2129"'); // lac
    expect(svg).toContain('stroke="#4f8a6b"'); // autoroute
    expect(svg).toContain('stroke-dasharray="3 3"'); // chemin
    expect(svg).toContain('vector-effect="non-scaling-stroke"');
    // L'ordre de la maquette : forêts et eau sous les routes.
    expect(svg.indexOf("#1a4434")).toBeLessThan(svg.indexOf("#4f8a6b"));
    expect(svg).not.toMatch(/<script|href=/);
  });

  it("forêts et rues seulement quand la carte est assez détaillée", () => {
    const loin = svgDeLaTuile(lireGeometries(tuile(), COUCHES_TRAITS, filtreTraits(7), CHAMPS_TRAITS), 7);
    expect(loin).not.toContain("#1a4434");
    expect(loin).not.toContain("#2f5c4a");
    expect(loin).toContain("#4f8a6b");
  });
});

describe("noms des lieux d'une tuile", () => {
  const lieux = lieuxDeLaTuile(lireGeometries(tuile(), COUCHES_LIEUX, filtreLieux(12), CHAMPS_LIEUX));

  it("villes et villages dans la tuile, lacs au milieu de leur ligne, noms français et anglais", () => {
    expect(lieux.map((l) => l.nom)).toEqual(["Genève", "Anières", "Lac Léman"]);
    expect(lieux[0]).toEqual({ x: 128, y: 128, classe: "city", rang: 4, nom: "Genève", en: "Geneva" });
    expect(lieux[2]).toMatchObject({ x: 187.5, y: 31.3, classe: "lake", fr: "Le Léman", en: "Lake Geneva" });
  });

  it("posés sur la carte sans se chevaucher, dans la langue de la page", () => {
    const t = { z: 12, x: 0, y: 0, gauche: 0, haut: 0 };
    const vue: [number, number, number, number] = [0, 0, 256, 256];
    const fr = nomsSurCarte([{ tuile: t, lieux }], vue, "fr");
    expect(fr.map((n) => n.nom)).toEqual(["Genève", "Le Léman", "Anières"]);
    // Genève est au centre (le lieu choisi) : son nom passe juste au-dessus ou au-dessous.
    expect(fr[0]!.x).toBe(50);
    expect(Math.abs(fr[0]!.y - 50)).toBeGreaterThan(2);
    expect(fr[1]).toMatchObject({ eau: true, telephone: true });
    expect(nomsSurCarte([{ tuile: t, lieux }], vue, "en").map((n) => n.nom)).toContain("Lake Geneva");
    expect(nomsSurCarte([{ tuile: t, lieux }], vue, "fr", 1)).toHaveLength(1);
  });
});

describe("Web Mercator et tuiles de la carte", () => {
  it("coordonnées « monde » et échelle", () => {
    expect(mercator(0, 0, 0)).toEqual([128, 128]);
    expect(mercator(-180, 85.0511, 1)[0]).toBe(0);
    expect(mercator(-180, 85.0511, 1)[1]).toBeCloseTo(0, 1);
    // À l'équateur, au niveau 0 : 256 unités pour environ 40 075 km.
    expect(unitesParKm(0, 0) * 40075).toBeCloseTo(256, 0);
  });

  it("niveau de zoom selon le rayon (Genève : 12, 9, 7)", () => {
    expect([5, 25, 100].map((r) => zoomDuFond(46.2, r))).toEqual([12, 9, 7]);
    expect(zoomDuFond(89, 0.01)).toBe(14);
    expect(zoomDuFond(0, 20000)).toBe(4);
  });

  it("tuiles qui couvrent la carte, numéros ramenés dans le monde près de l'antiméridien", () => {
    expect(tuilesDuFond([100, 100, 300, 300], 3).map((t) => [t.x, t.y])).toEqual([
      [0, 0], [1, 0], [0, 1], [1, 1],
    ]);
    const bord = tuilesDuFond([-100, 300, 200, 200], 3);
    expect(bord.map((t) => t.x)).toEqual([7, 0]);
    expect(bord[0]!.gauche).toBe(-256);
    expect(tuilesDuFond([0, 0, 2000, 2000], 4).length).toBeLessThanOrEqual(9);
  });

  it("adresse d'une tuile et lecture des paramètres", () => {
    const t = { z: 12, x: 2117, y: 1453 };
    expect(adresseTuileFond(t)).toBe("/fond/12/2117/1453.svg");
    expect(lireTuileFond("12", "2117", "1453.svg")).toEqual(t);
    expect(lireTuileFond("12", "2117", "1453.png")).toBeUndefined();
    expect(lireTuileFond("12", "2117", "1453")).toBeUndefined();
    expect(lireTuileFond("3", "1", "1.svg")).toBeUndefined(); // trop loin
    expect(lireTuileFond("15", "1", "1.svg")).toBeUndefined(); // trop près
    expect(lireTuileFond("4", "16", "1.svg")).toBeUndefined(); // hors du monde
    expect(lireTuileFond("4", "-1", "1.svg")).toBeUndefined();
    expect(lireTuileFond(undefined, "1", "1.svg")).toBeUndefined();
  });
});
