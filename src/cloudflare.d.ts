// Variables du Worker (wrangler.jsonc et secrets Cloudflare), lues par
// `import { env } from "cloudflare:workers"`. À compléter quand on en ajoute.
declare module "cloudflare:workers" {
  export interface Env {
    /** « local », « test » ou, plus tard, « production ». */
    ENVIRONNEMENT?: string;
    /** Clé de connexion Sentry (secret Cloudflare, absente en local). */
    SENTRY_DSN?: string;
    /** Clé de l'API Pl@ntNet (secret Cloudflare, lot 9) ; en local, dans `.dev.vars`. */
    PLANTNET_CLE?: string;
    /** Compteurs d'« Identifier une plante » (Durable Object, lot 9, src/lib/identifier/compteur.ts). */
    COMPTEUR_IDENTIFICATIONS?: DurableObjectNamespace<{
      reserver(jour: string, limite: number): Promise<{ accepte: boolean; nombre: number }>;
      restant(jour: string): Promise<number | undefined>;
      noterRestant(jour: string, restant: number): Promise<void>;
    }>;
    /** Fichiers du site (dist/), lus par le serveur sans requête extérieure (wrangler.jsonc). */
    ASSETS?: { fetch(requete: Request | URL | string): Promise<Response> };
    /** Version déployée (identifiant qui change à chaque mise en ligne), clé du cache des fiches. */
    VERSION?: { id: string; tag?: string; timestamp?: string };
  }
  export const env: Env;

  // Durable Objects : seulement ce que le site utilise (stockage clé-valeur, alarme, appels de méthodes).
  export interface DurableObjectStorage {
    get<T>(cle: string): Promise<T | undefined>;
    put<T>(cle: string, valeur: T): Promise<void>;
    deleteAll(): Promise<void>;
    getAlarm(): Promise<number | null>;
    setAlarm(moment: number | Date): Promise<void>;
  }
  export interface DurableObjectState {
    storage: DurableObjectStorage;
  }
  export interface DurableObjectId {
    toString(): string;
  }
  export interface DurableObjectNamespace<T> {
    idFromName(nom: string): DurableObjectId;
    get(id: DurableObjectId): T;
  }
  export abstract class DurableObject<E = Env> {
    protected ctx: DurableObjectState;
    protected env: E;
    constructor(ctx: DurableObjectState, env: E);
    alarm?(): Promise<void>;
  }
}
