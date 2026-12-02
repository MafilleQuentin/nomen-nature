// Doublure du module « cloudflare:workers » pour les tests unitaires (vitest.config.ts) : un
// environnement modifiable par chaque test et une classe DurableObject minimale.
export const env: Record<string, unknown> = {};

export class DurableObject {
  protected ctx: unknown;
  protected env: unknown;
  constructor(ctx: unknown, environnement: unknown) {
    this.ctx = ctx;
    this.env = environnement;
  }
}
