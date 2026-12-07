// Environnements Cloudflare (étape 6, QUE-50) : le site de test et le vrai site, lus comme Wrangler
// les lit. Les liaisons qui ne s'héritent pas (cache, compteurs) doivent être répétées partout ;
// chaque mode de construction choisit le bon environnement.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { unstable_readConfig } from "wrangler";

const lire = (env?: string) => unstable_readConfig({ config: "wrangler.jsonc", ...(env ? { env } : {}) }, { hideWarnings: true });

describe("environnements Cloudflare", () => {
  const local = lire();

  test.each([
    ["test", "nomen-nature-test", "test.nomenature.org"],
    ["production", "nomen-nature-production", "nomenature.org"],
  ])("%s : son Worker, son domaine, les mêmes liaisons qu'en local", (env, nom, domaine) => {
    const config = lire(env);
    expect(config.name).toBe(nom);
    expect(config.routes).toEqual([{ pattern: domaine, custom_domain: true }]);
    expect(config.vars).toEqual({ ENVIRONNEMENT: env });
    expect(config.version_metadata).toEqual(local.version_metadata);
    expect(config.durable_objects).toEqual(local.durable_objects);
    expect(config.migrations).toEqual(local.migrations);
    expect(config.assets).toEqual(local.assets);
    expect(config.observability).toEqual(local.observability);
  });

  test("chaque mode de construction choisit son environnement", () => {
    expect(readFileSync(".env.essai", "utf8")).toMatch(/^CLOUDFLARE_ENV=test$/m);
    expect(readFileSync(".env.public", "utf8")).toMatch(/^CLOUDFLARE_ENV=production$/m);
    const scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts as Record<string, string>;
    expect(scripts["deploy:test"]).toBe("astro build --mode essai && wrangler deploy");
    expect(scripts["deploy:prod"]).toBe("astro build --mode public && wrangler deploy");
  });
});
