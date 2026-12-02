// Compteurs d'« Identifier une plante » (lot 9, QUE-39 ; décision du 02.12.2026), dans un Durable
// Object de Cloudflare (offre gratuite, stockage SQLite) :
//
// - un compteur par visiteur et par jour, nommé par une empreinte (HMAC de son adresse IP et du
//   jour, voir serveur.ts) : rien de lisible, deux jours impossibles à relier ;
// - le nombre d'identifications restantes du jour chez Pl@ntNet (instance « quota »), noté après
//   chaque réponse.
//
// Tout est effacé à minuit UTC (alarme), quand le quota de Pl@ntNet repart.
import { DurableObject } from "cloudflare:workers";
import { prochainMinuit } from "./plantnet.ts";

interface Etat {
  jour: string;
  nombre: number;
}

export class CompteurIdentifications extends DurableObject {
  /** Programme l'effacement de tout le compteur au prochain minuit UTC. */
  private async effacerCeSoir() {
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(prochainMinuit());
  }

  /** Compte une identification si le visiteur n'a pas atteint la limite du jour. */
  async reserver(jour: string, limite: number): Promise<{ accepte: boolean; nombre: number }> {
    const etat = await this.ctx.storage.get<Etat>("etat");
    const nombre = etat?.jour === jour ? etat.nombre : 0;
    if (nombre >= limite) return { accepte: false, nombre };
    await this.ctx.storage.put<Etat>("etat", { jour, nombre: nombre + 1 });
    await this.effacerCeSoir();
    return { accepte: true, nombre: nombre + 1 };
  }

  /** Identifications restantes du jour chez Pl@ntNet, si on les connaît. */
  async restant(jour: string): Promise<number | undefined> {
    const etat = await this.ctx.storage.get<Etat>("etat");
    return etat?.jour === jour ? etat.nombre : undefined;
  }

  /** Note le nombre d'identifications restantes donné par Pl@ntNet. */
  async noterRestant(jour: string, restant: number): Promise<void> {
    await this.ctx.storage.put<Etat>("etat", { jour, nombre: restant });
    await this.effacerCeSoir();
  }

  override async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
