import { test, expect } from "@playwright/test";
import { entrar, instalarInterceptacoes } from "./harness";

/*
 * Fumaça: prova que o sistema sobe, que o login funciona e que as telas
 * principais montam sem erro de JavaScript. É a base mínima sobre a qual dá
 * para escrever teste de comportamento com segurança.
 */

// Espelha o NAV de PontoApp.tsx. Fechamento do mês, Usuários e Backup saíram da
// barra lateral e viraram abas dentro de Configurações — por isso não estão aqui.
const VIEWS = [
  "Painel",
  "Lançar ponto",
  "Recibos",
  "Empresas",
  "Arquivos",
  "Configurações",
];

test("todas as telas montam sem erro de página", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));

  await entrar(page);

  for (const v of VIEWS) {
    await page.getByRole("navigation").getByRole("button", { name: v, exact: true }).first().click();
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
  }

  expect(erros, `erros de página: ${erros.join(" | ")}`).toEqual([]);
});

test("as fixtures do Supabase chegam à tela", async ({ page }) => {
  await entrar(page);
  // Afirma sobre o dado, não sobre a redação do painel: o texto do dashboard
  // muda a cada ajuste de layout, o nome da empresa vindo do banco não.
  await page.getByRole("navigation").getByRole("button", { name: "Empresas", exact: true }).first().click();
  await expect(page.getByText("Aurora Alimentos").first()).toBeVisible();
});

test("sem sessão, a home manda para o login", async ({ page }) => {
  await instalarInterceptacoes(page);
  await page.goto("/");
  await page.waitForURL(/\/login/, { timeout: 15_000 });
  await expect(page.getByPlaceholder("E-mail")).toBeVisible();
});
