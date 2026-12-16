// « Autour de moi » (lot 8, QUE-35 et QUE-36) : position dans l'adresse, villes GeoNames, projection inverse, espèces proches.
import { describe, expect, it } from "vitest";
import {
  adresseChoixAutour,
  adresseObservation,
  adresseRecherche,
  classesDesPoints,
  DIAMETRES_POINTS,
  especesAutour,
  especesFloutees,
  flouter,
  informationEspece,
  LISTE_COL_XR,
  lireChoixAutour,
  MAX_ESPECES_GBIF,
  MAX_LIGNES,
  nombreEspeces,
  pointsDuCercle,
  positionObservee,
  pucesGroupesAutour,
  pucesRayon,
  RAYONS,
  tuilesDuCercle,
  vueLocale,
} from "../../src/lib/autour/especes.ts";
import { adressesTraduites, lienCarte, lireDemande } from "../../src/lib/autour/page.ts";
import type { EspecePays } from "../../src/lib/carte/especes-pays.ts";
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

describe("espèces proches (QUE-36)", () => {
  const position = { latitude: 46.2, longitude: 6.15 };
  const espece = (id: string, groupe: string, nom: string): EspecePays => ({
    id,
    adresse: nom.toLowerCase().replace(" ", "-"),
    nom,
    nomFr: "",
    nomEn: "",
    uicn: "LC",
    groupe,
    photo: "",
    observations: 1,
  });
  const connues = [espece("A", "oiseaux", "Passer domesticus"), espece("B", "amphibiens", "Bufo bufo"), espece("C", "oiseaux", "Turdus merula")];
  const reponse = (noms: [string, number][]) => ({ facets: [{ field: "SPECIES_KEY", counts: noms.map(([name, count]) => ({ name, count })) }] });

  it("lit le rayon, le groupe et le nombre de lignes ; ignore les valeurs inconnues", () => {
    expect(lireChoixAutour(new URLSearchParams("rayon=25&groupe=oiseaux&n=36"))).toEqual({ rayon: 25, groupe: "oiseaux", nombre: 36 });
    expect(lireChoixAutour(new URLSearchParams("rayon=7&groupe=dragons&n=9999"))).toEqual({ rayon: undefined, groupe: "", nombre: MAX_LIGNES });
  });

  it("adresse avec les choix, sans les valeurs par défaut", () => {
    expect(adresseChoixAutour(position, "fr", {})).toBe("/fr/autour-de-moi?lat=46.20&lon=6.15");
    expect(adresseChoixAutour(position, "en", { rayon: 100, groupe: "oiseaux", nombre: 36 })).toBe(
      "/en/near-me?lat=46.20&lon=6.15&rayon=100&groupe=oiseaux&n=36",
    );
  });

  it("demande à GBIF les observations dans la nature, dans le rayon, par espèce du Catalogue of Life", () => {
    const adresse = new URL(adresseRecherche(position, 25));
    expect(adresse.searchParams.get("geoDistance")).toBe("46.2,6.15,25km");
    expect(adresse.searchParams.get("checklistKey")).toBe(LISTE_COL_XR);
    expect(adresse.searchParams.getAll("basisOfRecord")).not.toContain("PRESERVED_SPECIMEN");
    expect(adresse.searchParams.getAll("basisOfRecord")).not.toContain("LIVING_SPECIMEN");
    expect(adresse.searchParams.get("facet")).toBe("speciesKey");
  });

  it("garde les espèces connues du site, dans l'ordre de GBIF (les plus observées autour d'abord)", () => {
    const especes = especesAutour(
      reponse([
        ["C", 90],
        ["Z", 50],
        ["A", 10],
      ]),
      connues,
    );
    expect(especes.map((e) => [e.id, e.autour])).toEqual([
      ["C", 90],
      ["A", 10],
    ]);
    expect(informationEspece(especes[0]!, "fr")).toBe("Oiseaux · 90 observations");
    expect(informationEspece({ ...especes[1]!, autour: 1 }, "en")).toBe("Birds · 1 observation");
  });

  it("nombre d'espèces : exact, ou « plus de » quand GBIF a atteint sa limite", () => {
    expect(nombreEspeces(reponse([["A", 1]]))).toEqual({ nombre: 1, auMoins: false });
    expect(nombreEspeces(reponse(Array.from({ length: MAX_ESPECES_GBIF }, (_, i) => [String(i), 1] as [string, number])))).toEqual({
      nombre: MAX_ESPECES_GBIF,
      auMoins: true,
    });
  });

  it("puces du rayon et des groupes présents", () => {
    const rayons = pucesRayon(position, "fr", 25, "oiseaux");
    expect(rayons.map((p) => [p.libelle, p.actif])).toEqual([
      ["5 km", false],
      ["25 km", true],
      ["100 km", false],
    ]);
    expect(rayons[2]?.lien).toBe("/fr/autour-de-moi?lat=46.20&lon=6.15&rayon=100&groupe=oiseaux");
    const groupes = pucesGroupesAutour(
      especesAutour(
        reponse([
          ["B", 3],
          ["A", 2],
        ]),
        connues,
      ),
      position,
      "fr",
      5,
      "",
    );
    expect(groupes.map((p) => p.libelle)).toEqual(["Tous", "Oiseaux", "Amphibiens"]);
  });

  it("tuiles de densité qui couvrent le cercle (1 à 4, environ 16 hexagones sur le diamètre)", () => {
    for (const rayon of RAYONS) {
      const { tuiles, hexagones } = tuilesDuCercle(position, rayon);
      expect(tuiles.length).toBeGreaterThanOrEqual(1);
      expect(tuiles.length).toBeLessThanOrEqual(4);
      expect(hexagones).toBeGreaterThanOrEqual(8);
      const taille = 180 / 2 ** tuiles[0]!.z;
      expect(taille).toBeGreaterThan((2 * rayon) / 111);
    }
    expect(tuilesDuCercle(position, 5).tuiles[0]?.z).toBe(10);
    // Près de l'antiméridien, les tuiles passent de l'autre côté.
    expect(tuilesDuCercle({ latitude: 0, longitude: 179.99 }, 100).tuiles.map((t) => t.x)).toContain(0);
  });

  it("hexagones dans le cercle seulement", () => {
    const tuile = { z: 10, x: 1058, y: 249 };
    const taille = 180 / 2 ** 10;
    const objet = (longitude: number, latitude: number) => ({
      x: ((longitude + 180) / taille - tuile.x) * 4096,
      y: ((90 - latitude) / taille - tuile.y) * 4096,
      proprietes: { total: 12 },
    });
    const couches = [{ nom: "occurrence", etendue: 4096, objets: [objet(6.15, 46.19), objet(6.0, 46.1)] }];
    const points = pointsDuCercle(couches, tuile, position, 5);
    expect(points).toHaveLength(1);
    expect(points[0]?.total).toBe(12);
  });

  it("vue locale : un carré en Web Mercator autour du cercle, le lieu au centre, couvert par les tuiles du fond", () => {
    const vue = vueLocale(position, 5, [{ longitude: 6.15, latitude: 46.2, total: 100 }]);
    const [x, y, l, h] = vue.vue;
    expect(vue.z).toBe(12);
    expect(l).toBeCloseTo(h, 6);
    expect(x + l / 2).toBeCloseTo(vue.centre[0], 1);
    expect(y + h / 2).toBeCloseTo(vue.centre[1], 1);
    expect(vue.cercle).toMatch(/^M[\d. ]+(L[\d. ]+){71}Z$/);
    expect(vue.dehors.startsWith(`M${x} ${y}h`)).toBe(true);
    expect(vue.points).toHaveLength(1);
    expect(vue.points[0]?.r).toBeCloseTo((4.5 * l) / 600, 2); // seule case : taille moyenne, 9 px
    // Les tuiles du fond couvrent tout le carré.
    expect(Math.min(...vue.tuiles.map((t) => t.gauche))).toBeLessThanOrEqual(x);
    expect(Math.max(...vue.tuiles.map((t) => t.gauche + 256))).toBeGreaterThanOrEqual(x + l);
    expect(Math.max(...vue.tuiles.map((t) => t.haut + 256))).toBeGreaterThanOrEqual(y + h);
  });

  it("taille des points : selon le nombre d'observations, comparé aux autres cases de la carte", () => {
    // 20 cases de 1 à 20 observations : le quart le moins observé, puis jusqu'à la moitié, 85 %, le reste.
    const totaux = Array.from({ length: 20 }, (_, i) => i + 1);
    expect(classesDesPoints(totaux)).toEqual([0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3]);
    // Mêmes classes quel que soit l'ordre de grandeur (5 km ou 100 km).
    expect(classesDesPoints(totaux.map((t) => t * 50_000))).toEqual(classesDesPoints(totaux));
    // Toutes égales, ou une seule : taille moyenne.
    expect(classesDesPoints([7, 7, 7])).toEqual([2, 2, 2]);
    expect(classesDesPoints([3])).toEqual([2]);
    expect(classesDesPoints([])).toEqual([]);
    // Sur la carte : de 4 à 13 px de diamètre (carte de 600 px).
    const points = totaux.map((total, i) => ({ longitude: 6.12 + i * 0.002, latitude: 46.2, total }));
    const vue = vueLocale(position, 5, points);
    const px = (r: number) => Math.round((2 * r * 600) / vue.vue[2]);
    expect(vue.points.map((p) => px(p.r))).toEqual(classesDesPoints(totaux).map((c) => DIAMETRES_POINTS[c]));
  });

  it("espèces menacées : zone floue à 1 km près, jamais la position exacte", () => {
    const exacte = { latitude: 46.20431, longitude: 6.14321 };
    const floue = flouter(exacte);
    expect(floue).toEqual(flouter({ latitude: 46.2045, longitude: 6.1435 })); // même case
    expect(floue).not.toEqual(exacte);
    expect(distanceKm(exacte.latitude, exacte.longitude, floue.latitude, floue.longitude)).toBeLessThan(0.8);
    const vue = vueLocale(position, 5, [], [{ nom: "Tourterelle des bois", position: exacte }]);
    const [zone] = vue.zones;
    const [xFloue] = vueLocale(position, 5, [], [{ nom: "", position: floue }]).zones.map((z) => z.x);
    expect(zone?.x).toBe(xFloue);
    expect(zone?.nom).toBe("Tourterelle des bois");
    // 1 km de rayon à 5 km (au moins 9 px de la carte de 600 px).
    expect(zone!.r).toBeGreaterThan((9 * vue.vue[2]) / 600);
    expect(zone!.gauche).toBeGreaterThan(0);
    expect(zone!.haut).toBeLessThan(100);
  });

  it("zones floues : au plus 3, sans se recouvrir, seulement dans la carte", () => {
    const zone = (nom: string, latitude: number, longitude: number) => ({ nom, position: { latitude, longitude } });
    const vue = vueLocale(position, 5, [], [
      zone("A", 46.2, 6.15),
      zone("B", 46.2003, 6.1502), // même case que A
      zone("C", 46.23, 6.12),
      zone("D", 46.17, 6.19),
      zone("E", 46.16, 6.1),
      zone("Loin", 48.85, 2.35),
    ]);
    expect(vue.zones.map((z) => z.nom)).toEqual(["A", "C", "D"]);
  });

  it("espèces floutées : seulement VU, EN et CR, au plus 6 ; position lue dans la réponse de GBIF", () => {
    const e = (id: string, uicn?: string) => ({ id, uicn, autour: 1 }) as unknown as Parameters<typeof especesFloutees>[0][number];
    const menacees = especesFloutees([e("1", "LC"), e("2", "VU"), e("3"), e("4", "EN"), e("5", "CR"), e("6", "NT")]);
    expect(menacees.map((m) => m.id)).toEqual(["2", "4", "5"]);
    expect(especesFloutees(Array.from({ length: 8 }, (_, i) => e(String(i), "VU")))).toHaveLength(6);
    expect(positionObservee({ results: [{ decimalLatitude: 46.2, decimalLongitude: 6.1 }] })).toEqual({ latitude: 46.2, longitude: 6.1 });
    expect(positionObservee({ results: [] })).toBeUndefined();
    expect(positionObservee({})).toBeUndefined();
    expect(adresseObservation("6ZXPY", position, 5)).toContain(`checklistKey=${LISTE_COL_XR}`);
  });
});
