// « Autour de moi » (lot 8, QUE-35) : position dans l'adresse, villes GeoNames, projection inverse.
import { describe, expect, it } from "vitest";
import { adressesTraduites, lienCarte, lireDemande } from "../../src/lib/autour/page.ts";
import { adressePosition, arrondir, enTexte, estArrondie, formaterPosition, lirePosition } from "../../src/lib/autour/position.ts";
import {
  chercherVilles,
  cleVille,
  distanceKm,
  fichierCase,
  fichierRecherche,
  villeProche,
  type VilleCase,
  type VilleRecherche,
} from "../../src/lib/autour/villes.ts";
import { inverser, projeter } from "../../src/lib/carte/projection.ts";
import ge from "../fixtures/donnees/villes/recherche/ge.json";
import cases from "../fixtures/donnees/villes/cases/40_0.json";

const parametres = (texte: string) => new URLSearchParams(texte);

describe("position dans l'adresse", () => {
  it("lit la latitude et la longitude, arrondies à deux décimales", () => {
    expect(lirePosition(parametres("lat=46.2044&lon=6.1432"))).toEqual({ latitude: 46.2, longitude: 6.14 });
    expect(lirePosition(parametres("lat=-33.87&lon=151.21"))).toEqual({ latitude: -33.87, longitude: 151.21 });
  });

  it("refuse une position absente, mal écrite ou hors de la Terre", () => {
    expect(lirePosition(parametres("lat=46.2"))).toBeUndefined();
    expect(lirePosition(parametres("lat=abc&lon=6"))).toBeUndefined();
    expect(lirePosition(parametres("lat=1e2&lon=6"))).toBeUndefined();
    expect(lirePosition(parametres("lat=91&lon=6"))).toBeUndefined();
    expect(lirePosition(parametres("lat=46&lon=-181"))).toBeUndefined();
  });

  it("n'accepte que deux décimales exactes (sinon le serveur redirige)", () => {
    const p = lirePosition(parametres("lat=46.2&lon=6.14"))!;
    expect(estArrondie(parametres("lat=46.2&lon=6.14"), p)).toBe(false);
    expect(estArrondie(parametres("lat=46.20&lon=6.14"), p)).toBe(true);
    expect(adressePosition(p, "fr")).toBe("/fr/autour-de-moi?lat=46.20&lon=6.14");
    expect(adressePosition(p, "en")).toBe("/en/near-me?lat=46.20&lon=6.14");
  });

  it("n'écrit jamais « -0.00 »", () => {
    expect(arrondir(-0.001)).toBe(0);
    expect(enTexte(-0.001)).toBe("0.00");
    expect(enTexte(-0.006)).toBe("-0.01");
  });

  it("affiche la position comme la maquette", () => {
    expect(formaterPosition({ latitude: 46.2, longitude: 6.14 })).toBe("46.20°N · 6.14°E");
    expect(formaterPosition({ latitude: -33.87, longitude: -70.65 })).toBe("33.87°S · 70.65°W");
  });
});

describe("villes", () => {
  it("clé de recherche sans accents, majuscules ni ponctuation", () => {
    expect(cleVille("Saint-Étienne")).toBe("saintetienne");
    expect(cleVille("Genève")).toBe("geneve");
    expect(cleVille("Œiras")).toBe("oeiras");
    expect(cleVille("Łódź")).toBe("lodz");
    expect(cleVille("北京")).toBe("");
    expect(fichierRecherche("geneve")).toBe("ge");
    expect(fichierRecherche("g")).toBeUndefined();
  });

  it("trouve Genève par son nom français, anglais ou allemand", () => {
    const villes = ge as VilleRecherche[];
    for (const texte of ["Genève", "geneve", "Geneva", "Genf"]) expect(chercherVilles(villes, texte)[0]?.slice(0, 3)).toEqual(["Genève", "Geneva", "CH"]);
  });

  it("met d'abord les noms exacts, puis les villes les plus peuplées", () => {
    const villes: VilleRecherche[] = [
      ["Parisville", "Parisville", "US", "", 1, 1, 9_000_000, ["parisville"]],
      ["Paris", "Paris", "FR", "Île-de-France", 48.85, 2.35, 2_000_000, ["paris"]],
      ["Paris", "Paris", "US", "Texas", 33.66, -95.56, 25_000, ["paris"]],
    ];
    expect(chercherVilles(villes, "paris").map((v) => v[2])).toEqual(["FR", "US", "US"]);
    expect(chercherVilles(villes, "p")).toEqual([]);
  });

  it("case de 10 degrés d'un point", () => {
    expect(fichierCase(46.2, 6.14)).toBe("40_0");
    expect(fichierCase(-33.87, -70.65)).toBe("-40_-80");
  });

  it("nomme un point par la plus grande ville à moins de 15 km, sinon la plus proche à moins de 50 km", () => {
    const villes = cases as VilleCase[];
    expect(villeProche(villes, 46.18, 6.13)?.[0]).toBe("Genève");
    expect(villeProche(villes, 48.9, 2.29)?.[0]).toBe("Paris");
    expect(villeProche(villes, 45, 5)).toBeUndefined();
    expect(Math.round(distanceKm(46.2, 6.15, 48.86, 2.35))).toBe(411);
  });
});

describe("choix sur la carte", () => {
  it("la projection inverse retrouve le point de départ", () => {
    for (const [lon, lat] of [
      [6.14, 46.2],
      [-70.65, -33.87],
      [151.21, -33.87],
      [0, 0],
      [-179, 80],
    ] as const) {
      const [x, y] = projeter(lon, lat);
      const point = inverser(x, y)!;
      expect(point[0]).toBeCloseTo(lon, 6);
      expect(point[1]).toBeCloseTo(lat, 6);
    }
  });

  it("rien hors du monde (coins de la carte)", () => {
    expect(inverser(0, 0)).toBeUndefined();
  });
});

describe("ce que demande l'adresse", () => {
  const url = (chemin: string) => new URL(chemin, "http://localhost");

  it("demande de position sans paramètre", () => {
    expect(lireDemande(url("/fr/autour-de-moi"), "fr")).toEqual({ mode: "demande" });
  });

  it("redirige vers la position arrondie, refuse une position impossible", () => {
    expect(lireDemande(url("/fr/autour-de-moi?lat=46.2&lon=6.14"), "fr")).toEqual({ redirection: "/fr/autour-de-moi?lat=46.20&lon=6.14" });
    expect(lireDemande(url("/fr/autour-de-moi?lat=99&lon=6"), "fr")).toBe("inconnu");
  });

  it("carte du monde, d'un continent (chaque pays mène à son centre), continent inconnu", () => {
    expect(lireDemande(url("/fr/autour-de-moi?carte"), "fr")).toEqual({ mode: "carte", liens: {} });
    const europe = lireDemande(url("/fr/autour-de-moi?carte=europe"), "fr");
    expect(europe).toMatchObject({ mode: "carte", continent: "EUROPE" });
    expect((europe as { liens: Record<string, string> }).liens["ch"]).toMatch(/^\/fr\/autour-de-moi\?lat=46\.\d\d&lon=7\.\d\d$/);
    expect(lireDemande(url("/en/near-me?carte=atlantis"), "en")).toBe("inconnu");
    expect(lienCarte("en", "NORTH_AMERICA")).toBe("/en/near-me?carte=north-america");
  });

  it("garde les paramètres dans l'autre langue", () => {
    expect(adressesTraduites({ mode: "lieu", position: { latitude: 46.2, longitude: 6.14 }, coordonnees: "" }, ["fr", "en"])).toEqual({
      fr: "/fr/autour-de-moi?lat=46.20&lon=6.14",
      en: "/en/near-me?lat=46.20&lon=6.14",
    });
    expect(adressesTraduites({ mode: "carte", continent: "SOUTH_AMERICA", liens: {} }, ["fr", "en"])).toEqual({
      fr: "/fr/autour-de-moi?carte=amerique-du-sud",
      en: "/en/near-me?carte=south-america",
    });
    expect(adressesTraduites({ mode: "ville", texte: "Genève", villes: [] }, ["fr", "en"]).en).toBe("/en/near-me?ville=Gen%C3%A8ve");
  });
});
