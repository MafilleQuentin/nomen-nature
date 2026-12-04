// Pages du site hors fiches, pour /sitemap-pages.xml (lot 10, QUE-43) : accueil, identifier,
// autour de moi, espèces menacées, pages de texte (QUE-42), continents, groupes et pays (ceux qui
// ont des listes ce mois-ci). Les pages de recherche (« noindex ») et les variantes avec un choix
// (?groupe=…, ?tri=…) n'y sont pas. Le test du navigateur vérifie que chaque adresse du plan répond.
import { langues, type Langue } from "../i18n/langues.ts";
import { t } from "../i18n/textes.ts";
import { CONTINENTS } from "./carte/continents.ts";
import { adressePays } from "./carte/pays.ts";
import { lienContinent, lienGroupe, lienPays, traductions, type Page } from "./liens.ts";
import { adresseGroupe } from "./listes/liste.ts";
import type { PagePlan } from "./plan.ts";

const parLangue = (adresse: (l: Langue) => string) => Object.fromEntries(langues.map((l) => [l, adresse(l)])) as Record<Langue, string>;

/** Pages de la table des adresses : x-default vers la racine (accueil, identifier, pages de texte), sinon vers le français. */
function pageFixe(page: Page, parDefaut: "racine" | "fr", lastmod?: string): PagePlan {
  const versions = traductions(page);
  return { versions, parDefaut: parDefaut === "racine" ? "/" : versions.fr, ...(lastmod ? { lastmod } : {}) };
}

/** Une page dont l'adresse change avec la langue ; x-default vers le français, comme la page. */
function pageTraduite(versions: Record<Langue, string>, lastmod?: string): PagePlan {
  return { versions, parDefaut: versions.fr, ...(lastmod ? { lastmod } : {}) };
}

/**
 * Pages du plan. `codesPays` : pays qui ont des listes ce mois-ci (codes ISO en minuscules) ;
 * `date` : date de l'import, pour les pages faites des données du mois.
 */
export function pagesDuSite(codesPays: readonly string[], date?: string): PagePlan[] {
  const groupes = Object.keys(t("fr").groupes);
  return [
    pageFixe("accueil", "racine", date),
    pageFixe("identifier", "racine"),
    pageFixe("autourDeMoi", "fr"),
    pageFixe("menacees", "fr", date),
    pageFixe("aPropos", "racine"),
    pageFixe("sources", "racine", date),
    pageFixe("confidentialite", "racine"),
    pageFixe("mentionsLegales", "racine"),
    ...Object.values(CONTINENTS).map((c) => pageTraduite(parLangue((l) => lienContinent(c.adresse, l)), date)),
    ...groupes.map((g) => pageTraduite(parLangue((l) => lienGroupe(adresseGroupe(g, l), l)), date)),
    ...[...codesPays].sort().map((code) => pageTraduite(parLangue((l) => lienPays(adressePays(code, l), l)), date)),
  ];
}
