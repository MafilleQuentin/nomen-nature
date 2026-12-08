// Photos des fiches (lot 4, QUE-24) : adresses des vignettes Commons et du relais, licences
// iNaturalist acceptées, nettoyage du champ « auteur » de Commons.
import { describe, expect, it } from "vitest";
import {
  codeLicence,
  estLargeurCommons,
  galerie,
  indicesDePresence,
  observationMontrable,
  observationsUtiles,
  licenceInaturalist,
  photoGbifRelayee,
  photoInaturalistRelayee,
  photosDesObservations,
  nomCommons,
  relaisCommons,
  relaisInaturalist,
  sourceInaturalist,
  srcsetCommons,
  texteBrut,
  vignetteCommons,
  type Photo,
} from "../../src/lib/especes/photos.ts";
import { imageLigne } from "../../src/lib/especes/image-ligne.ts";

describe("photos Wikimedia Commons", () => {
  it("calcule l'adresse de la vignette WebP (chemin par l'empreinte MD5)", () => {
    expect(vignetteCommons("Paprastasis azuolas.JPG", 500)).toBe(
      "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dc/Paprastasis_azuolas.JPG/500px-Paprastasis_azuolas.JPG.webp",
    );
    expect(nomCommons(" Quercus robur.jpg ")).toBe("Quercus_robur.jpg");
  });

  it("relaie par notre serveur, aux tailles standard de Wikimedia seulement", () => {
    expect(relaisCommons("Fulda Buchfinkweibchen (2012).JPG", 330)).toBe("/photos/commons/330/Fulda_Buchfinkweibchen_(2012).JPG");
    expect(estLargeurCommons(500)).toBe(true);
    expect(estLargeurCommons(400)).toBe(false);
    // Petites vignettes des listes (QUE-47).
    expect(estLargeurCommons(120)).toBe(true);
    expect(estLargeurCommons(250)).toBe(true);
  });

  it("ne propose pas de vignette plus large que l'original", () => {
    expect(srcsetCommons("A.jpg", 522)).toBe("/photos/commons/330/A.jpg 330w, /photos/commons/500/A.jpg 500w");
    expect(srcsetCommons("A.jpg", 4000)).toContain("960w");
    expect(srcsetCommons("A.jpg", 4000, 500)).not.toContain("960w");
    expect(srcsetCommons("A.jpg", 200)).toBe("/photos/commons/330/A.jpg 330w");
  });

  it("nettoie le champ auteur (HTML) et le raccourcit", () => {
    expect(texteBrut('<a href="//commons.wikimedia.org/wiki/User:X">Jean&nbsp;Dupont</a> &amp; <span>Marie</span>')).toBe("Jean Dupont & Marie");
    expect(texteBrut("a".repeat(100), 20)).toBe(`${"a".repeat(19)}…`);
  });
});

describe("photos iNaturalist", () => {
  it("accepte les licences libres, refuse « tous droits réservés » et « ND »", () => {
    expect(licenceInaturalist("cc-by-nc")?.nom).toBe("CC BY-NC 4.0");
    expect(licenceInaturalist("CC0")?.lien).toBe("https://creativecommons.org/publicdomain/zero/1.0/");
    expect(licenceInaturalist(null)).toBeUndefined();
    expect(licenceInaturalist("cc-by-nd")).toBeUndefined();
    expect(licenceInaturalist("cc-by-nc-nd")).toBeUndefined();
  });

  it("relaie les photos du seau public d'iNaturalist", () => {
    expect(relaisInaturalist(211669479, "medium", "jpeg")).toBe("/photos/inaturalist/211669479/medium.jpeg");
    expect(sourceInaturalist(211669479, "large", "jpg")).toBe("https://inaturalist-open-data.s3.amazonaws.com/photos/211669479/large.jpg");
  });
});

describe("photo d'une ligne d'espèce (QUE-47)", () => {
  const photo: Photo = {
    source: "commons",
    src: "",
    srcset: "",
    srcsetCarte: "",
    vignette: "",
    apercu: "",
    largeur: 3000,
    hauteur: 2000,
    auteur: '<a href="//commons.wikimedia.org/wiki/User:Willow">Willow</a>',
    licence: "CC BY-SA 3.0",
    lienLicence: "",
    page: "",
  };

  it("vignette de 120 px, aperçu de 250 et 500 px, crédit court", () => {
    expect(imageLigne("Betula pubescens.jpg", photo, "fr")).toEqual({
      vignette: "/photos/commons/120/Betula_pubescens.jpg",
      apercu: "/photos/commons/250/Betula_pubescens.jpg",
      srcsetApercu: "/photos/commons/250/Betula_pubescens.jpg 250w, /photos/commons/500/Betula_pubescens.jpg 500w",
      credit: "Photo : Willow, CC BY-SA 3.0",
    });
  });

  it("pas d'aperçu de 500 px pour une photo plus petite", () => {
    expect(imageLigne("A.jpg", { ...photo, largeur: 400 }, "en").srcsetApercu).toBe("/photos/commons/250/A.jpg 250w");
    expect(imageLigne("A.jpg", photo, "en").credit).toBe("Photo: Willow, CC BY-SA 3.0");
  });
});

describe("galerie de photos d'une fiche (QUE-48)", () => {
  const photoApi = (id: number, licence: string | null, extension = "jpeg") => ({
    id,
    license_code: licence,
    attribution: `(c) Auteur ${id}, some rights reserved`,
    attribution_name: `Auteur ${id}`,
    medium_url: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/medium.${extension}`,
    original_dimensions: { width: 1920, height: 1440 },
  });

  it("relaie une photo iNaturalist sous licence libre, avec sa vignette et son crédit", () => {
    expect(photoInaturalistRelayee(photoApi(110607739, "cc-by-nc"))).toEqual({
      source: "inaturalist",
      src: "/photos/inaturalist/110607739/medium.jpeg",
      srcset: "/photos/inaturalist/110607739/medium.jpeg 500w",
      srcsetOrdinateur: "/photos/inaturalist/110607739/large.jpeg 1024w",
      srcsetCarte: "/photos/inaturalist/110607739/medium.jpeg 500w",
      vignette: "/photos/inaturalist/110607739/square.jpeg",
      apercu: "/photos/inaturalist/110607739/large.jpeg",
      largeur: 1920,
      hauteur: 1440,
      auteur: "Auteur 110607739",
      licence: "CC BY-NC 4.0",
      lienLicence: "https://creativecommons.org/licenses/by-nc/4.0/",
      page: "https://www.inaturalist.org/photos/110607739",
    });
  });

  it("écarte « tous droits réservés », « ND » et les formats inconnus", () => {
    expect(photoInaturalistRelayee(photoApi(1, null))).toBeUndefined();
    expect(photoInaturalistRelayee(photoApi(2, "cc-by-nc-nd"))).toBeUndefined();
    expect(photoInaturalistRelayee(photoApi(3, "cc-by", "gif"))).toBeUndefined();
  });

  it("la photo de la fiche d'abord, sans doublon, 6 au plus", () => {
    const photos = [1, 2, 3, 4, 5, 6, 7].map((id) => photoInaturalistRelayee(photoApi(id, "cc-by"))!);
    const resultat = galerie(photos[1], photos);
    expect(resultat.map((p) => p.page.split("/").pop())).toEqual(["2", "1", "3", "4", "5", "6"]);
  });

  it("moins de deux photos : pas de galerie", () => {
    const seule = photoInaturalistRelayee(photoApi(1, "cc0"))!;
    expect(galerie(seule, [seule])).toEqual([]);
    expect(galerie(undefined, [])).toEqual([]);
    expect(galerie(undefined, [seule, photoInaturalistRelayee(photoApi(2, "cc0"))!])).toHaveLength(2);
  });
});

describe("photos d'observations d'iNaturalist publiées par GBIF (v1.2.2)", () => {
  const media = (id: number, licence = "http://creativecommons.org/licenses/by-nc/4.0/", auteur = `Auteur ${id}`) => ({
    type: "StillImage",
    identifier: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/original.jpg`,
    license: licence,
    creator: auteur,
    rightsHolder: auteur,
  });

  it("lit le code de licence d'une adresse Creative Commons", () => {
    expect(codeLicence("http://creativecommons.org/publicdomain/zero/1.0/")).toBe("cc0");
    expect(codeLicence("http://creativecommons.org/licenses/by/4.0/")).toBe("cc-by");
    expect(codeLicence("https://creativecommons.org/licenses/by-nc-sa/4.0/")).toBe("cc-by-nc-sa");
    expect(codeLicence("http://creativecommons.org/licenses/by-nc-nd/4.0/")).toBe("cc-by-nc-nd");
    expect(codeLicence("Tous droits réservés")).toBeUndefined();
    expect(codeLicence(undefined)).toBeUndefined();
  });

  it("relaie une photo du seau public d'iNaturalist sous licence acceptée", () => {
    const photo = photoGbifRelayee(media(211669479));
    expect(photo?.src).toBe("/photos/inaturalist/211669479/medium.jpg");
    expect(photo?.vignette).toBe("/photos/inaturalist/211669479/square.jpg");
    expect(photo?.auteur).toBe("Auteur 211669479");
    expect(photo?.licence).toBe("CC BY-NC 4.0");
    expect(photo?.page).toBe("https://www.inaturalist.org/photos/211669479");
  });

  it("refuse les licences ND, les autres adresses et les sons", () => {
    expect(photoGbifRelayee(media(1, "http://creativecommons.org/licenses/by-nd/4.0/"))).toBeUndefined();
    expect(photoGbifRelayee({ ...media(1), identifier: "https://static.inaturalist.org/photos/1/original.jpg" })).toBeUndefined();
    expect(photoGbifRelayee({ ...media(1), type: "Sound" })).toBeUndefined();
  });

  it("garde une photo par observation et par auteur, 6 au plus", () => {
    const observations = [
      { media: [media(1, "http://creativecommons.org/licenses/by-nd/4.0/"), media(2)] },
      { media: [media(3, undefined, "Auteur 2")] },
      { media: [] },
      {},
      ...[4, 5, 6, 7, 8, 9].map((id) => ({ media: [media(id)] })),
    ];
    const photos = photosDesObservations(observations);
    expect(photos.map((p) => p.page.split("/").pop())).toEqual(["2", "4", "5", "6", "7", "8"]);
  });
});

describe("photos sans animal mort ni simple trace (08.12.2026)", () => {
  const media = (id: number) => ({
    type: "StillImage",
    identifier: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/original.jpg`,
    license: "http://creativecommons.org/licenses/by/4.0/",
    creator: `Auteur ${id}`,
    rightsHolder: `Auteur ${id}`,
  });
  const indice = (i: string | string[]) => JSON.stringify({ evidenceOfPresence: i });
  const numeros = (photos: Photo[]) => photos.map((p) => Number(p.page.split("/").pop()));

  it("lit ce que montre une observation", () => {
    expect(indicesDePresence(indice("organism"))).toEqual(["organism"]);
    expect(indicesDePresence(indice(["Organism", "track"]))).toEqual(["organism", "track"]);
    expect(indicesDePresence(undefined)).toEqual([]);
    expect(indicesDePresence("pas du JSON")).toEqual([]);
  });

  it("écarte les animaux morts et les simples traces", () => {
    expect(observationMontrable({ vitality: "dead", dynamicProperties: indice("organism") })).toBe(false);
    expect(observationMontrable({ vitality: "Dead" })).toBe(false);
    expect(observationMontrable({ dynamicProperties: indice("track") })).toBe(false);
    expect(observationMontrable({ dynamicProperties: indice("bone") })).toBe(false);
    expect(observationMontrable({ dynamicProperties: indice(["organism", "scat"]) })).toBe(false);
    expect(observationMontrable({ vitality: "alive", dynamicProperties: indice("organism") })).toBe(true);
    expect(observationMontrable({})).toBe(true);
  });

  it("met les animaux notés vivants d'abord et retire les photos exclues ou mortes", () => {
    const photos = photosDesObservations([
      { media: [media(1)] },
      { vitality: "dead", media: [media(2)] },
      { vitality: "alive", media: [media(3)] },
      { dynamicProperties: indice("track"), media: [media(4)] },
      { vitality: "alive", media: [media(5)] },
    ]);
    expect(numeros(photos)).toEqual([3, 5, 1]);
  });

  it("réduit la réponse de GBIF aux observations montrables et aux champs utiles", () => {
    const reduites = observationsUtiles([
      { vitality: "dead", media: [media(1)] },
      { vitality: "alive", media: [{ ...media(2), format: "image/jpeg" } as never] },
    ]);
    expect(reduites).toHaveLength(1);
    expect(Object.keys(reduites[0]!.media![0]!).sort()).toEqual(["creator", "identifier", "license", "rightsHolder", "type"]);
  });
});
