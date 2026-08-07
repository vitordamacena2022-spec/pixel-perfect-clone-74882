import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * O carregamento não pode ficar preso, e não pode esvaziar o cache.
 *
 * Dois defeitos do mesmo trecho, os dois introduzidos junto com os grupos — a
 * funcionalidade em uso quando o escritório relatou empresas sumindo depois de
 * agrupar.
 *
 * 1. `listGrupos()` tinha `await` DENTRO do `finally`, antes de `booted`. O
 *    try/catch cobria o erro, não cobria "a resposta nunca chega". Como
 *    `salvarEmpresas` enfileira enquanto `!booted`, um GET pendurado fazia o
 *    cadastro parar de gravar em silêncio: a tela renderiza do cache, o botão
 *    responde, o drawer fecha, e nada sai do navegador. No recarregamento
 *    seguinte volta o estado antigo — que é exatamente "salvei e sumiu".
 *
 * 2. `if (dbE.length || dbF.length)` decidia por DUAS coleções com uma
 *    condição. Bastava vir uma ficha para `setEmpresas([])` esvaziar a tela e
 *    `stSet("cp_empresas", [])` sobrescrever a última cópia local. Retorno
 *    vazio passageiro virava perda permanente naquele navegador.
 */

const irParaEmpresas = (page: Page) =>
  page.getByRole("navigation").getByRole("button", { name: "Empresas", exact: true }).first().click();

const cartaoDe = (page: Page, empresa: RegExp) =>
  page.locator("section").filter({ has: page.getByRole("button", { name: empresa }) }).first();

test("grupos pendurado não impede o cadastro de gravar", async ({ page }) => {
  test.slow();

  const escritas: string[] = [];
  page.on("request", (r) => {
    if (/\/rest\/v1\/empresas/.test(r.url()) && r.method() !== "GET") {
      try {
        const corpo = JSON.parse(r.postData() || "{}");
        const linha = Array.isArray(corpo) ? corpo[0] : corpo;
        if (linha?.nome) escritas.push(linha.nome);
      } catch { /* corpo não-JSON */ }
    }
  });

  // O GET de grupos nunca responde. Sem erro, sem timeout: pendurado.
  await page.route("**/rest/v1/grupos**", (route) => {
    if (route.request().method() === "GET") return new Promise(() => {});
    return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });

  await entrar(page);

  // O boot tem de terminar mesmo assim: grupo é conveniência, não requisito.
  await expect(page.locator(".cp-app"), "grupo travado não pode prender o carregamento")
    .toHaveAttribute("data-carregando", "false", { timeout: 30_000 });

  await irParaEmpresas(page);
  const cab = cartaoDe(page, /Aurora Alimentos/i).locator("header button[aria-expanded]").first();
  if ((await cab.getAttribute("aria-expanded")) !== "true") await cab.click();
  await cartaoDe(page, /Aurora Alimentos/i).getByRole("button", { name: /editar empresa/i }).first().click();
  await page.locator(".fld", { hasText: "Nome da empresa" }).locator("input").first().fill("Aurora Alimentos SA");
  await page.getByRole("button", { name: /salvar empresa/i }).first().click();

  await expect
    .poll(() => escritas, { timeout: 20_000 })
    .toContain("Aurora Alimentos SA");
});

test("banco sem empresas não apaga as que estavam no cache", async ({ page }) => {
  test.slow();

  /*
   * A ficha no banco NÃO é decoração: sem ela a condição defeituosa nunca é
   * alcançada, e este teste passava com e sem a correção. Era o `||` que
   * arrastava as empresas para o ramo de substituição, e ele só dispara quando
   * a OUTRA coleção volta cheia.
   */
  const FICHA = {
    id: "30000000-0000-4000-8000-0000000000f1",
    empresa_id: "10000000-0000-4000-8000-000000000001",
    funcionario_id: "20000000-0000-4000-8000-000000000001",
    funcionario_nome: "Alzira Nogueira",
    setor: null, mes: 6, ano: 2026,
    jornada: { sem: 8, sex: 8, sab: 4, tol: 10, confirmada: true },
    dias: {}, obs: [], status: "aberta", fechada_em: null, totais: null,
    created_at: "2026-06-01T00:00:00Z", updated_at: "2026-06-01T00:00:00Z",
  };

  // Primeira visita normal: o cache local fica com as empresas do fixture.
  await entrar(page, { fichasExtras: [FICHA] });
  await irParaEmpresas(page);
  await expect(cartaoDe(page, /Aurora Alimentos/i)).toBeVisible();

  /*
   * Agora o banco devolve empresas VAZIAS e uma ficha. É a forma exata do
   * defeito: com `||`, a presença da ficha arrastava as empresas para o ramo
   * de substituição.
   */
  await page.route("**/rest/v1/empresas**", (route) => {
    if (route.request().method() === "GET") {
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    return route.fallback();
  });

  await page.reload();
  await expect(page.locator(".cp-app")).toHaveAttribute("data-carregando", "false", { timeout: 30_000 });
  await irParaEmpresas(page);

  await expect(cartaoDe(page, /Aurora Alimentos/i), "leitura vazia não substitui o que já existia")
    .toBeVisible({ timeout: 15_000 });

  const cache = await page.evaluate(() => JSON.parse(localStorage.getItem("cp_empresas") || "[]"));
  expect(cache.length, "o cache local não pode ser sobrescrito com vazio").toBeGreaterThan(0);
});
