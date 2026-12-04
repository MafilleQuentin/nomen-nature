// Pages de texte (lot 10, QUE-42) : à propos, sources et crédits, confidentialité, mentions
// légales. Même gabarit (Figma « Écrans secondaires », 97:620, 97:681, 97:725, 97:794) : fil
// d'Ariane, bandeau « texte provisoire », surtitre, titre, chapô, sections, « Sur cette page »,
// date de mise à jour. Fonctions pures, testées dans tests/unit/pages-texte.test.ts.
import type { Langue } from "../i18n/langues.ts";

/** Adresse de contact du site (Cloudflare Email Routing, QUE-49). Jamais une adresse personnelle. */
export const CONTACT = "contact@nomenature.org";

export interface SectionTexte {
  /** Ancre de la section (#en-bref), pour « Sur cette page ». */
  id: string;
  titre: string;
  /** Paragraphes ; liens écrits [texte](adresse), {contact} pour l'adresse de contact. */
  paragraphes: string[];
  /** Liste à puces après les paragraphes (même écriture des liens). */
  liste?: string[];
}

export interface ContenuPageTexte {
  /** Titre de l'onglet et des moteurs de recherche. */
  titrePage: string;
  description: string;
  /** Nom de la page dans le fil d'Ariane et le surtitre. */
  nom: string;
  titre: string;
  chapo: string;
  sections: SectionTexte[];
  /** Date de la dernière mise à jour du texte (AAAA-MM-JJ). */
  miseAJour: string;
  /** « Sur cette page » (encadré à droite sur ordinateur). */
  sommaire: boolean;
}

export type Segment = { texte: string } | { texte: string; href: string };

const LIEN = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Découpe un texte en morceaux de texte et en liens ([texte](adresse)) ; {contact} devient un lien mailto. */
export function segments(texte: string): Segment[] {
  const source = texte.replaceAll("{contact}", `[${CONTACT}](mailto:${CONTACT})`);
  const morceaux: Segment[] = [];
  let debut = 0;
  for (const m of source.matchAll(LIEN)) {
    if (m.index > debut) morceaux.push({ texte: source.slice(debut, m.index) });
    morceaux.push({ texte: m[1] ?? "", href: m[2] ?? "" });
    debut = m.index + m[0].length;
  }
  if (debut < source.length) morceaux.push({ texte: source.slice(debut) });
  return morceaux;
}

/** Lien vers un autre site (nouvel onglet, comme sur la fiche) ; pas un lien interne ni mailto. */
export const estExterne = (href: string) => /^https?:\/\//.test(href);

/** « 4 décembre 2026 », « 4 December 2026 ». */
export function dateLisible(iso: string, langue: Langue): string {
  const [annee, mois, jour] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(annee ?? 2026, (mois ?? 1) - 1, jour ?? 1));
  return new Intl.DateTimeFormat(langue === "fr" ? "fr-CH" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}
