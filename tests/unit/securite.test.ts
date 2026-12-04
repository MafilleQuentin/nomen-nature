// En-têtes de sécurité (QUE-45) : src/lib/securite.ts et public/_headers.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ajouterEnTetesSecurite, avecEnTetesSecurite, EN_TETES_SECURITE } from "../../src/lib/securite.ts";

/** En-têtes de la règle « /* » de public/_headers. */
function regleGenerale(): Record<string, string> {
  const lignes = readFileSync(new URL("../../public/_headers", import.meta.url), "utf8").split(/\r?\n/);
  const debut = lignes.indexOf("/*");
  expect(debut).toBeGreaterThanOrEqual(0);
  const entetes: Record<string, string> = {};
  for (const ligne of lignes.slice(debut + 1)) {
    if (!/^\s+\S/.test(ligne)) break;
    const i = ligne.indexOf(":");
    entetes[ligne.slice(0, i).trim()] = ligne.slice(i + 1).trim();
  }
  return entetes;
}

describe("en-têtes de sécurité", () => {
  it("public/_headers (fichiers statiques) et le serveur envoient les mêmes", () => {
    expect(regleGenerale()).toEqual(EN_TETES_SECURITE);
  });
  it("pas de règle de cache dans la règle générale (l'adaptateur Astro ajoute la sienne pour /_astro/*)", () => {
    expect(Object.keys(regleGenerale())).not.toContain("Cache-Control");
  });
  it("une page qui a sa propre politique de référent la garde", () => {
    const entetes = new Headers({ "Referrer-Policy": "no-referrer" });
    ajouterEnTetesSecurite(entetes);
    expect(entetes.get("Referrer-Policy")).toBe("no-referrer");
    expect(entetes.get("X-Content-Type-Options")).toBe("nosniff");
  });
  it("une réponse aux en-têtes non modifiables est copiée", async () => {
    const redirection = Response.redirect("https://nomenature.org/fr", 302);
    const reponse = avecEnTetesSecurite(redirection);
    expect(reponse.status).toBe(302);
    expect(reponse.headers.get("Location")).toBe("https://nomenature.org/fr");
    expect(reponse.headers.get("Strict-Transport-Security")).toBe(EN_TETES_SECURITE["Strict-Transport-Security"]);
  });
});
