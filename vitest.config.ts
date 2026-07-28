import { defineConfig } from "vitest/config";

/*
 * Config própria do vitest, separada do vite.config.ts.
 *
 * Motivo: o vite.config.ts carrega o plugin @lovable.dev/mcp-js, que falha ao
 * iniciar no Windows — ele compara `src/routes` (com barra normal) contra o
 * caminho resolvido pelo sistema (com barra invertida) e aborta com
 * "routesDir must resolve under ...". Resultado: `npm test` não executava
 * nenhum teste nesta plataforma.
 *
 * Os testes unitários só usam imports relativos, então não precisam dos plugins
 * do app. Este arquivo os isola e o comando volta a funcionar em qualquer SO.
 */
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    exclude: ["node_modules", "dist", ".output", "e2e"],
  },
});
