// Pages de texte (QUE-42) et citations des données du mois (QUE-44) : src/lib/pages-texte.ts,
// src/lib/sources.ts et les textes de src/i18n/pages-texte.ts.
import { describe, expect, it } from "vitest";
import { contenuPageTexte, textesCitations, type PageTexte } from "../../src/i18n/pages-texte.ts";
import { langues } from "../../src/i18n/langues.ts";
import { CONTACT, dateLisible, estExterne, segments } from "../../src/lib/pages-texte.ts";
import { citations, licenceLisible, sectionCitations, type FichierSources } from "../../src/lib/sources.ts";

describe("liens dans les textes", () => {
  it("découpe le texte et les liens", () => {
    expect(segments("Voir [GitHub](https://github.com) et [la page](/fr/a-propos).")).toEqual([
      { texte: "Voir " },
      { texte: "GitHub", href: "https://github.com" },
      { texte: " et " },
      { texte: "la page", href: "/fr/a-propos" },
      { texte: "." },
    ]);
  });
  it("{contact} devient un lien mailto vers l'adresse du site", () => {
    expect(segments("Écris-nous : {contact}.")).toEqual([{ texte: "Écris-nous : " }, { texte: CONTACT, href: `mailto:${CONTACT}` }, { texte: "." }]);
  });
  it("un texte sans lien reste entier", () => {
    expect(segments("Rien à signaler")).toEqual([{ texte: "Rien à signaler" }]);
  });
  it("seuls les liens http(s) sont des liens vers d'autres sites", () => {
    expect(estExterne("https://www.gbif.org")).toBe(true);
    expect(estExterne("/fr/confidentialite")).toBe(false);
    expect(estExterne("mailto:contact@nomenature.org")).toBe(false);
  });
  it("date de mise à jour lisible dans chaque langue", () => {
    expect(dateLisible("2026-12-04", "fr")).toBe("4 décembre 2026");
    expect(dateLisible("2026-12-04", "en")).toBe("4 December 2026");
  });
});

describe("textes des pages", () => {
  const cles: PageTexte[] = ["aPropos", "sources", "confidentialite", "mentionsLegales"];
  for (const langue of langues) {
    for (const cle of cles) {
      it(`${cle} (${langue}) : ancres uniques, textes non vides, liens bien formés`, () => {
        const contenu = contenuPageTexte(cle, langue);
        const ids = contenu.sections.map((s) => s.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(id).toMatch(/^[a-z-]+$/);
        for (const s of contenu.sections) {
          expect(s.titre).not.toBe("");
          for (const texte of [...s.paragraphes, ...(s.liste ?? [])]) {
            expect(texte).not.toMatch(/\[[^\]]*$|\]\([^)]*$/);
            for (const m of segments(texte)) if ("href" in m) expect(m.href).toMatch(/^(https:\/\/|\/(fr|en)\/|mailto:)/);
          }
        }
      });
    }
  }
  it("les liens internes restent dans la langue de la page", () => {
    for (const langue of langues) {
      for (const cle of ["aPropos", "sources", "confidentialite", "mentionsLegales"] as const) {
        for (const s of contenuPageTexte(cle, langue).sections) {
          for (const m of s.paragraphes.flatMap(segments)) if ("href" in m && m.href.startsWith("/")) expect(m.href.startsWith(`/${langue}/`)).toBe(true);
        }
      }
    }
  });
  it("l'adresse de contact, jamais une adresse personnelle", () => {
    const tout = JSON.stringify([contenuPageTexte("mentionsLegales", "fr"), contenuPageTexte("confidentialite", "en")]);
    expect(tout).toContain("{contact}");
    // Adresses courriel (Pl@ntNet n'en est pas une : pas de domaine).
    expect(tout.match(/[\w.-]+@[\w-]+\.[\w.-]+/g) ?? []).toEqual([]);
  });
});

describe("citations des données du mois", () => {
  const sources: FichierSources = {
    construction: "2026-11-23T12:29:41.596Z",
    catalogue_of_life: { edition: "COL26.10 XR", doi: "10.48580/dgzlf", licence: "CC BY 4.0", citation: "Catalogue of Life (COL26.10 XR), https://doi.org/10.48580/dgzlf" },
    gbif: [
      {
        doi: "10.15468/dl.hjxn9v",
        lignes: 1734319,
        licence: "http://creativecommons.org/licenses/by-nc/4.0/legalcode",
        citation: "GBIF.org (2026-11-23) GBIF Occurrence Download https://doi.org/10.15468/dl.hjxn9v",
      },
    ],
    geonames: { licence: "CC BY 4.0", citation: "GeoNames (https://www.geonames.org), villes de plus de 15 000 habitants, CC BY 4.0" },
  };

  it("licences lisibles", () => {
    expect(licenceLisible("http://creativecommons.org/licenses/by-nc/4.0/legalcode")).toBe("CC BY-NC 4.0");
    expect(licenceLisible("https://creativecommons.org/publicdomain/zero/1.0/")).toBe("CC0");
    expect(licenceLisible("CC BY 4.0")).toBe("CC BY 4.0");
  });
  it("chaque DOI devient un lien, avec le nombre de lignes et la licence", () => {
    const lignes = citations(sources, "fr");
    expect(lignes[0]).toBe("Catalogue of Life (COL26.10 XR), [https://doi.org/10.48580/dgzlf](https://doi.org/10.48580/dgzlf) — CC BY 4.0");
    expect(lignes[1]).toMatch(/^GBIF\.org \(2026-11-23\) GBIF Occurrence Download \[https:\/\/doi\.org\/10\.15468\/dl\.hjxn9v\]\(https:\/\/doi\.org\/10\.15468\/dl\.hjxn9v\) — 1.734.319 lignes, CC BY-NC 4\.0$/);
    // Licence déjà dans la citation : pas répétée.
    expect(lignes[2]).toBe("GeoNames (https://www.geonames.org), villes de plus de 15 000 habitants, CC BY 4.0");
    expect(citations(sources, "en")[1]).toContain("1,734,319 rows");
  });
  it("section datée de l'import, ou texte d'attente sans fichier", () => {
    const section = sectionCitations(sources, "fr", textesCitations.fr);
    expect(section.paragraphes[0]).toMatch(/^Données de la mise à jour du 23 novembre 2026\./);
    expect(section.liste).toHaveLength(3);
    expect(sectionCitations(undefined, "en", textesCitations.en)).toEqual({ id: "citations", titre: "Citations and DOIs", paragraphes: [textesCitations.en.sansDonnees] });
  });
});
