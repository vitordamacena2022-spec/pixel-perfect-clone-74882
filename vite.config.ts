// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/tanstack/vite";

// O mcpPlugin não inicia no Windows (verificado nas versões 0.23.0 e 0.24.0).
// Ele faz assertContains(projectRoot, resolve(projectRoot, "src/routes")): no
// Windows o projectRoot chega normalizado com barra normal e o resolve() do Node
// devolve barra invertida, então o startsWith nunca casa e o Vite aborta antes de
// subir. Não é questão de configuração — falha por construção nessa plataforma.
//
// Como o MCP só é servido pela infra do Lovable (Linux), desligá-lo no Windows
// permite rodar e testar o projeto localmente sem afetar em nada o publicado.
const ehWindows = process.platform === "win32";

export default defineConfig({
  /*
   * Alvo de deploy: VERCEL.
   *
   * O @lovable.dev/vite-tanstack-config configura o nitro usando cloudflare
   * como alvo padrao. Este preset sobrescreve esse padrao — sem ele o build
   * gera artefato de Worker, que a Vercel nao sabe servir.
   *
   * O wrangler.jsonc continua no repo, mas fica inerte: ele existia para
   * versionar as vars publicas porque `wrangler deploy` apaga variavel de
   * texto que nao esteja na config. A Vercel nao tem esse comportamento
   * destrutivo — la as variaveis vivem no painel do projeto e nao somem em
   * build nenhum.
   */
  nitro: { preset: "vercel" },

  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    plugins: ehWindows ? [] : [mcpPlugin()],
  },
});
