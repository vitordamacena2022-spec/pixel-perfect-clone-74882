import { defineConfig, devices } from "@playwright/test";

// Nenhum teste desta suíte escreve no Supabase de produção: `e2e/harness.ts`
// intercepta as chamadas e devolve fixtures fixas.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"]],
  // 8090 e não 8080: a pasta antiga (ponto-folha) roda na 8080, e reusar o
  // servidor errado faz os testes baterem no app errado sem avisar.
  use: {
    baseURL: "http://localhost:8090",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev -- --port 8090 --strictPort",
    url: "http://localhost:8090",
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
