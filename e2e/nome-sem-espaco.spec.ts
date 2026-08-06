import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * Nome com espaço sobrando não pode entrar no cadastro.
 *
 * Aconteceu de verdade: três empresas "The Best" no banco, e uma delas gravada
 * como "The Best " — com espaço no fim. Na tela as três eram idênticas; na
 * ordenação, uma caía em outro lugar, e nenhuma busca exata as juntava.
 *
 * O `salvar()` do editor só usava `trim()` para conferir se o nome estava
 * vazio, e gravava o texto cru.
 */

const irParaEmpresas = (page: Page) =>
  page.getByRole("navigation").getByRole("button", { name: "Empresas", exact: true }).first().click();

test("o espaço sobrando some ao salvar a empresa", async ({ page }) => {
  const gravados: string[] = [];
  page.on("request", (r) => {
    if (/\/rest\/v1\/empresas/.test(r.url()) && r.method() !== "GET") {
      try {
        const corpo = JSON.parse(r.postData() || "{}");
        const linha = Array.isArray(corpo) ? corpo[0] : corpo;
        if (linha?.nome) gravados.push(linha.nome);
      } catch { /* corpo não-JSON */ }
    }
  });

  await entrar(page);
  await irParaEmpresas(page);
  await page.getByRole("button", { name: /nova empresa/i }).first().click();

  // Do jeito que a pessoa digita sem perceber: espaço no fim e espaço duplo.
  await page.locator(".fld", { hasText: "Nome" }).locator("input").first().fill("The  Best ");
  await page.locator(".fld", { hasText: "Cidade" }).locator("input").first().fill(" Jaciara ");
  await page.getByRole("button", { name: /salvar empresa/i }).first().click();

  await expect.poll(() => gravados, { timeout: 15_000 }).not.toHaveLength(0);
  expect(gravados[gravados.length - 1], "o que foi ao banco tem de estar limpo").toBe("The Best");
});

/*
 * Não há teste "a lista mostra o nome limpo" de propósito: os seletores de
 * texto do Playwright normalizam espaço em branco, então eles enxergam
 * "The  Best " e "The Best" como o mesmo texto. Um teste desses passaria com e
 * sem a correção — pareceria cobertura e não seria.
 *
 * Por isso o teste acima olha o que sai na REQUISIÇÃO, que é onde a diferença
 * de fato existe.
 */
