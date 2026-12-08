import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Zona horaria de la guardería: los tests de fechas no dependen del TZ de la
// máquina ni del runner de CI (que corre en UTC).
process.env.TZ = "America/Argentina/Buenos_Aires";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    // Los specs de e2e/ son de Playwright, no de Vitest (el include por
    // defecto también agarra *.spec.ts).
    exclude: ["**/node_modules/**", "**/dist/**", "e2e/**"],
  },
});
