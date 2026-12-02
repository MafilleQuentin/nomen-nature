// Lieu d'« Autour de moi » (lot 8, QUE-35 ; décision du 30.11.2026) : latitude et longitude
// arrondies à deux décimales (environ 1 km), dans l'adresse de la page
// (/fr/autour-de-moi?lat=46.20&lon=6.14). Jamais enregistrées : pas de cache, pas de journal.
import type { Langue } from "../../i18n/langues.ts";
import { lien } from "../liens.ts";

export interface Position {
  latitude: number;
  longitude: number;
}

/** Arrondi à deux décimales, sans « -0 ». */
export const arrondir = (n: number) => Math.round(n * 100) / 100 || 0;

/** Les deux décimales de l'adresse (« 46.20 »). */
export const enTexte = (n: number) => arrondir(n).toFixed(2);

/** Position de l'adresse (?lat=46.20&lon=6.14), ou rien si elle manque ou n'est pas sur la Terre. */
export function lirePosition(parametres: URLSearchParams): Position | undefined {
  const lat = parametres.get("lat");
  const lon = parametres.get("lon");
  if (!lat || !lon || !/^-?\d{1,3}(\.\d+)?$/.test(lat) || !/^-?\d{1,3}(\.\d+)?$/.test(lon)) return undefined;
  const latitude = Number(lat);
  const longitude = Number(lon);
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return undefined;
  return { latitude: arrondir(latitude), longitude: arrondir(longitude) };
}

/** Partie « ?lat=…&lon=… » de l'adresse d'une position. */
export const parametresPosition = (p: Position) => `?lat=${enTexte(p.latitude)}&lon=${enTexte(p.longitude)}`;

/** Adresse de la page d'une position. */
export const adressePosition = (p: Position, langue: Langue) => `${lien("autourDeMoi", langue)}${parametresPosition(p)}`;

/** L'adresse donne exactement deux décimales (sinon le serveur redirige vers la position arrondie). */
export function estArrondie(parametres: URLSearchParams, p: Position): boolean {
  return parametres.get("lat") === enTexte(p.latitude) && parametres.get("lon") === enTexte(p.longitude);
}

/** « 46.20°N · 6.14°E » (maquette). */
export function formaterPosition(p: Position): string {
  const lat = `${Math.abs(p.latitude).toFixed(2)}°${p.latitude >= 0 ? "N" : "S"}`;
  const lon = `${Math.abs(p.longitude).toFixed(2)}°${p.longitude >= 0 ? "E" : "W"}`;
  return `${lat} · ${lon}`;
}
