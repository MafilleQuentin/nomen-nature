// Tests unitaires (Vitest) : fonctions pures, sans navigateur ni serveur.
// Les tests dans un vrai navigateur sont dans tests/e2e (Playwright).
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Le module « cloudflare:workers » n'existe que dans le Worker : une doublure pour les tests.
  resolve: { alias: { "cloudflare:workers": fileURLToPath(new URL("./tests/unit/fixtures/cloudflare-workers.ts", import.meta.url)) } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
  },
});
