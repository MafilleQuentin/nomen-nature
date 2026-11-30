// Page « Autour de moi » (lot 8, QUE-35 ; décisions du 30.11.2026), rendue par notre serveur :
// ce que demande l'adresse (src/lib/autour/page.ts), complété par les fichiers des villes du
// paquet de données (villes trouvées, nom du lieu). Le lieu n'est jamais enregistré : pages sans
// cache (no-store), non indexées, sans « referrer », et aucun journal des requêtes (wrangler.jsonc).
import type { Langue } from "../../i18n/langues.ts";
import { nomDuPays } from "../carte/panneau.ts";
import { lireJson } from "../carte/serveur.ts";
import { lireDemande, type DemandeAutour, type VilleTrouvee } from "./page.ts";
import { adressePosition, type Position } from "./position.ts";
import { chercherVilles, cleVille, fichierCase, fichierRecherche, villeProche, type VilleCase, type VilleRecherche } from "./villes.ts";

/** Nom d'une ville dans la langue de la page. */
const nomVille = (v: VilleRecherche | VilleCase, langue: Langue) => (langue === "fr" ? v[0] : v[1]);

/** Villes dont un nom commence par le texte tapé ; région ajoutée seulement pour départager deux homonymes. */
export async function chercherUneVille(texte: string, langue: Langue, origine: URL): Promise<VilleTrouvee[]> {
  const fichier = fichierRecherche(cleVille(texte));
  if (!fichier) return [];
  const villes = chercherVilles((await lireJson<VilleRecherche[]>(`/donnees/villes/recherche/${fichier}.json`, origine)) ?? [], texte);
  const homonymes = (v: VilleRecherche) => villes.filter((w) => nomVille(w, langue) === nomVille(v, langue) && w[2] === v[2]).length > 1;
  return villes.map((v) => ({
    nom: nomVille(v, langue),
    detail: [homonymes(v) ? v[3] : "", nomDuPays(v[2], langue)].filter(Boolean).join(", "),
    lien: adressePosition({ latitude: v[4], longitude: v[5] }, langue),
  }));
}

/** Nom du lieu d'une position : la ville qui le nomme (« Genève »), ou rien. */
export async function nommerPosition(p: Position, langue: Langue, origine: URL): Promise<string | undefined> {
  const villes = await lireJson<VilleCase[]>(`/donnees/villes/cases/${fichierCase(p.latitude, p.longitude)}.json`, origine);
  const ville = villes && villeProche(villes, p.latitude, p.longitude);
  return ville && nomVille(ville, langue);
}

export async function chargerAutour(url: URL, langue: Langue): Promise<DemandeAutour> {
  const demande = lireDemande(url, langue);
  if (demande === "inconnu" || "redirection" in demande) return demande;
  if (demande.mode === "ville") return { ...demande, villes: await chercherUneVille(demande.texte, langue, url) };
  if (demande.mode === "lieu") {
    const nomLieu = await nommerPosition(demande.position, langue, url);
    return nomLieu ? { ...demande, nomLieu } : demande;
  }
  return demande;
}
