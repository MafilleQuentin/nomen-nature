// Plan du site des fiches bien documentées (lot 10, QUE-43) : lit les fiches du paquet de données
// (<dossier>/fiches/*.json) et écrit, dans <dossier>/plan/ :
// - especes-<n>.xml : fichiers de plan prêts à servir (FICHES_PAR_FICHIER fiches chacun, donc au
//   plus 20 000 adresses, sous la limite de 50 000), renvoyés tels quels par /sitemap-especes-<n>.xml ;
// - index.json : nombre de parties, de fiches et d'adresses, date de l'import.
//
// Seules les fiches complètes dans une langue y figurent, pour cette langue (même règle que la
// page, src/lib/especes/manques.ts) : environ 30 000 en français et 69 000 en anglais (décembre 2026).
// Une fiche sans photo Commons mais avec une photo iNaturalist trouvée à la visite est indexable
// sans être dans le plan : le plan n'en donne qu'une partie, jamais une fiche « noindex ».
//
// Appelé par l'import mensuel (étape 12) et par l'installation d'un paquet qui n'a pas encore de
// plan (paquets d'avant décembre 2026, paquet d'exemple des tests).
//
// Utilisation seule : node tools/donnees/plan.ts [dossier du paquet, public/donnees par défaut]
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Langue } from "../../src/i18n/langues.ts";
import type { FichierFiches } from "../../src/lib/especes/fiche.ts";
import { dateDuPaquet, FICHES_PAR_FICHIER, languesIndexables, nombreAdresses, pageEspece, xmlPlan, type IndexPlan } from "../../src/lib/plan.ts";

const texte = (v: unknown) => (typeof v === "string" ? v : "");

/** Fiches indexables d'un dossier de fiches, triées par adresse : [adresse, langues]. */
export function fichesIndexables(dossierFiches: string): [string, Langue[]][] {
  const resultat: [string, Langue[]][] = [];
  for (const nom of readdirSync(dossierFiches).filter((n) => n.endsWith(".json"))) {
    const fichier = JSON.parse(readFileSync(join(dossierFiches, nom), "utf8")) as FichierFiches;
    const i = (colonne: string) => fichier.colonnes.indexOf(colonne);
    const [adresse, nomFr, nomEn, photo, wikipediaFr, wikipediaEn] = ["adresse", "nom_fr", "nom_en", "photo", "wikipedia_fr", "wikipedia_en"].map(i);
    for (const ligne of fichier.lignes) {
      const v = (colonne: number | undefined) => texte(colonne === undefined ? "" : ligne[colonne]);
      const indexables = languesIndexables({ nomFr: v(nomFr), nomEn: v(nomEn), photo: v(photo), wikipediaFr: v(wikipediaFr), wikipediaEn: v(wikipediaEn) });
      if (indexables.length > 0 && v(adresse)) resultat.push([v(adresse), indexables]);
    }
  }
  return resultat.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

/** Écrit <dossier>/plan/ d'après <dossier>/fiches/ et la date de <dossier>/sources.json. */
export function ecrirePlan(dossier: string): IndexPlan {
  const sortie = join(dossier, "plan");
  const sources = join(dossier, "sources.json");
  const date = existsSync(sources) ? dateDuPaquet((JSON.parse(readFileSync(sources, "utf8")) as { construction?: string }).construction) : undefined;
  const fiches = fichesIndexables(join(dossier, "fiches"));
  rmSync(sortie, { recursive: true, force: true });
  mkdirSync(sortie, { recursive: true });
  let adresses = 0;
  let parties = 0;
  for (let debut = 0; debut < fiches.length; debut += FICHES_PAR_FICHIER) {
    const pages = fiches.slice(debut, debut + FICHES_PAR_FICHIER).map(([adresse, l]) => pageEspece(adresse, l, date));
    adresses += nombreAdresses(pages);
    parties++;
    writeFileSync(join(sortie, `especes-${parties}.xml`), xmlPlan(pages));
  }
  const index: IndexPlan = { parties, fiches: fiches.length, adresses, ...(date ? { date } : {}) };
  writeFileSync(join(sortie, "index.json"), JSON.stringify(index) + "\n");
  return index;
}

if (import.meta.main) {
  const dossier = process.argv[2] ?? "public/donnees";
  console.log(ecrirePlan(dossier));
}
