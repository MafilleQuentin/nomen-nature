// Plan du site et robots.txt (lot 10, QUE-43) : src/lib/plan.ts, src/lib/plan-pages.ts et
// l'outil qui écrit les fichiers des fiches (tools/donnees/plan.ts).
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ecrirePlan } from "../../tools/donnees/plan.ts";
import { dateDuPaquet, languesIndexables, MAX_ADRESSES, pageEspece, texteRobots, xmlIndex, xmlPlan, type PagePlan } from "../../src/lib/plan.ts";
import { pagesDuSite } from "../../src/lib/plan-pages.ts";

const complete = { nomFr: "Chêne pédonculé", nomEn: "English oak", photo: "Quercus robur.jpg", wikipediaFr: "Chêne_pédonculé", wikipediaEn: "Quercus_robur" };

describe("robots.txt", () => {
  it("le vrai site ouvre tout et donne son plan", () => {
    expect(texteRobots(false)).toBe("User-agent: *\nAllow: /\n\nSitemap: https://nomenature.org/sitemap-index.xml\n");
  });
  it("le site de test interdit tout, sans plan", () => {
    expect(texteRobots(true)).toBe("User-agent: *\nDisallow: /\n");
  });
});

describe("fiches indexables (même règle que la page)", () => {
  it("une fiche complète l'est dans les deux langues", () => {
    expect(languesIndexables(complete)).toEqual(["fr", "en"]);
  });
  it("sans nom anglais, seulement en français", () => {
    expect(languesIndexables({ ...complete, nomEn: "" })).toEqual(["fr"]);
  });
  it("un article dans une seule langue suffit pour les deux", () => {
    expect(languesIndexables({ ...complete, wikipediaFr: "" })).toEqual(["fr", "en"]);
  });
  it("sans photo ou sans article, dans aucune langue", () => {
    expect(languesIndexables({ ...complete, photo: "" })).toEqual([]);
    expect(languesIndexables({ ...complete, wikipediaFr: "", wikipediaEn: "" })).toEqual([]);
  });
});

describe("fichiers XML", () => {
  it("une fiche des deux langues : deux adresses, chacune avec les deux langues et x-default", () => {
    const xml = xmlPlan([pageEspece("quercus-robur", ["fr", "en"], "2026-11-23")]);
    expect(xml.match(/<url>/g)).toHaveLength(2);
    expect(xml).toContain("<loc>https://nomenature.org/fr/espece/quercus-robur</loc><lastmod>2026-11-23</lastmod>");
    expect(xml).toContain("<loc>https://nomenature.org/en/species/quercus-robur</loc>");
    expect(xml.match(/hreflang="en" href="https:\/\/nomenature.org\/en\/species\/quercus-robur"/g)).toHaveLength(2);
    expect(xml.match(/hreflang="x-default" href="https:\/\/nomenature.org\/fr\/espece\/quercus-robur"/g)).toHaveLength(2);
  });
  it("une fiche d'une seule langue n'annonce pas l'autre (elle porte « noindex »)", () => {
    const xml = xmlPlan([pageEspece("agrilus-cyanescens", ["fr"])]);
    expect(xml).toContain("<url><loc>https://nomenature.org/fr/espece/agrilus-cyanescens</loc></url>");
    expect(xml).not.toContain("hreflang");
    expect(xml).not.toContain("lastmod");
  });
  it("échappe les caractères réservés du XML", () => {
    expect(xmlPlan([{ versions: { fr: "/fr/a?b=1&c=2" } }])).toContain("<loc>https://nomenature.org/fr/a?b=1&amp;c=2</loc>");
  });
  it("refuse un fichier de plus de 50 000 adresses", () => {
    const pages: PagePlan[] = Array.from({ length: MAX_ADRESSES / 2 + 1 }, (_, i) => pageEspece(`espece-${i}`, ["fr", "en"]));
    expect(() => xmlPlan(pages)).toThrow(/50000/);
  });
  it("index des fichiers", () => {
    const xml = xmlIndex([{ chemin: "/sitemap-pages.xml", lastmod: "2026-11-23" }, { chemin: "/sitemap-especes-1.xml" }]);
    expect(xml).toContain("<sitemapindex");
    expect(xml).toContain("<sitemap><loc>https://nomenature.org/sitemap-pages.xml</loc><lastmod>2026-11-23</lastmod></sitemap>");
    expect(xml).toContain("<sitemap><loc>https://nomenature.org/sitemap-especes-1.xml</loc></sitemap>");
  });
  it("date de l'import, ou rien", () => {
    expect(dateDuPaquet("2026-11-23T12:29:41.596Z")).toBe("2026-11-23");
    expect(dateDuPaquet(undefined)).toBeUndefined();
    expect(dateDuPaquet("bientôt")).toBeUndefined();
  });
});

describe("pages du site hors fiches", () => {
  const pages = pagesDuSite(["fr", "ch"], "2026-11-23");
  const adresses = pages.flatMap((p) => Object.values(p.versions));

  it("accueil, identifier, autour de moi, espèces menacées et pages de texte, dans les deux langues", () => {
    for (const a of [
      "/fr",
      "/en",
      "/fr/identifier",
      "/en/identify",
      "/fr/autour-de-moi",
      "/en/near-me",
      "/fr/especes-menacees",
      "/en/threatened-species",
      "/fr/a-propos",
      "/en/about",
      "/fr/sources-et-credits",
      "/en/sources-and-credits",
      "/fr/confidentialite",
      "/en/privacy",
      "/fr/mentions-legales",
      "/en/legal-notice",
    ]) {
      expect(adresses).toContain(a);
    }
  });
  it("x-default comme les pages : la racine pour l'accueil, le français pour un pays", () => {
    expect(pages[0]).toMatchObject({ versions: { fr: "/fr", en: "/en" }, parDefaut: "/", lastmod: "2026-11-23" });
    expect(pages.find((p) => p.versions.fr === "/fr/pays/suisse")).toMatchObject({ versions: { en: "/en/country/switzerland" }, parDefaut: "/fr/pays/suisse" });
  });
  it("7 continents, 13 groupes, les pays donnés", () => {
    expect(adresses.filter((a) => a.startsWith("/fr/continent/"))).toHaveLength(7);
    expect(adresses).toContain("/en/continent/north-america");
    expect(adresses.filter((a) => a.startsWith("/fr/groupe/"))).toHaveLength(13);
    expect(adresses).toContain("/en/group/birds");
    expect(adresses.filter((a) => a.startsWith("/fr/pays/"))).toEqual(["/fr/pays/suisse", "/fr/pays/france"]);
  });
  it("pas de recherche (« noindex ») ni de date pour les pages sans données du mois", () => {
    expect(adresses.some((a) => a.includes("recherche") || a.includes("search"))).toBe(false);
    expect(pages.find((p) => p.versions.fr === "/fr/identifier")?.lastmod).toBeUndefined();
  });
});

describe("fichiers des fiches (tools/donnees/plan.ts)", () => {
  let dossier = "";
  afterEach(() => rmSync(dossier, { recursive: true, force: true }));

  it("seules les fiches complètes, dans leurs langues, datées de l'import", () => {
    dossier = mkdtempSync(join(tmpdir(), "plan-"));
    cpSync("tests/fixtures/donnees/fiches", join(dossier, "fiches"), { recursive: true });
    writeFileSync(join(dossier, "sources.json"), JSON.stringify({ construction: "2026-11-23T12:29:41.596Z" }));
    expect(ecrirePlan(dossier)).toEqual({ parties: 1, fiches: 2, adresses: 3, date: "2026-11-23" });
    const xml = readFileSync(join(dossier, "plan", "especes-1.xml"), "utf8");
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual([
      "https://nomenature.org/fr/espece/agrilus-cyanescens",
      "https://nomenature.org/fr/espece/quercus-robur",
      "https://nomenature.org/en/species/quercus-robur",
    ]);
    expect(JSON.parse(readFileSync(join(dossier, "plan", "index.json"), "utf8"))).toMatchObject({ parties: 1 });
  });
});
