// Règle « fiche courte » (QUE-23), seule et sans dépendance : la page d'une fiche (contenu.ts,
// affichage.ts) et le plan du site, construit par l'outil des données (tools/donnees/plan.ts,
// QUE-43), s'en servent tous les deux, pour que le plan ne liste jamais une fiche « noindex ».
import type { Langue } from "../../i18n/langues.ts";
import type { Fiche } from "./fiche.ts";

export type Manque = "nom" | "description" | "photo";

/**
 * Ce qui manque à une fiche pour être complète (QUE-23) : nom courant dans la langue de la page,
 * description (un article Wikipédia, quelle que soit sa langue), photo libre. Une fiche à laquelle il
 * manque au moins une de ces choses est une « fiche courte ». En français, c'est la règle
 * « bien documentée » du score (photo, nom français, article).
 */
export function manques(fiche: Pick<Fiche, "nomFr" | "nomEn" | "photo">, langue: Langue, avecArticle: boolean): Manque[] {
  const liste: Manque[] = [];
  if (!(langue === "fr" ? fiche.nomFr : fiche.nomEn)) liste.push("nom");
  if (!avecArticle) liste.push("description");
  if (!fiche.photo) liste.push("photo");
  return liste;
}
