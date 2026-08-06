import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * Filtros de busca salvos, por painel.
 *
 * A busca em Arquivos varre o acervo inteiro a cada pesquisa. Quem trabalha no
 * RH procura quase sempre dentro de "Recursos Humanos" e pagava o preço de
 * varrer o resto. O filtro salvo guarda o recorte — e, principalmente, a pasta
 * onde a varredura começa.
 */

const irParaArquivos = (page: Page) =>
  page.getByRole("navigation").getByRole("button", { name: "Arquivos", exact: true }).first().click();

test("o filtro padrão do painel já vem aplicado ao abrir Arquivos", async ({ page }) => {
  await entrar(page);
  await irParaArquivos(page);
  await page.getByRole("button", { name: /^Filtros/ }).click();

  await expect(page.getByTestId("filtro-salvo")).toHaveValue("40000000-0000-4000-8000-000000000001");

  // O recorte do filtro entrou nos campos, sem ninguém digitar nada.
  await expect(page.locator(".fld, label").filter({ hasText: "Extensão" }).locator("input")).toHaveValue("pdf");
});

test("a tela diz onde a busca vai começar", async ({ page }) => {
  await entrar(page);
  await irParaArquivos(page);
  await page.getByRole("button", { name: /^Filtros/ }).click();

  // É o ponto do recurso: a varredura recursiva parte da pasta do filtro, não
  // da raiz. Dizer isso na tela é o que torna o ganho visível.
  await expect(page.getByTestId("estado-indice")).toContainText("busca começa em Recursos Humanos");
});

test("dá para voltar ao acervo inteiro", async ({ page }) => {
  await entrar(page);
  await irParaArquivos(page);
  await page.getByRole("button", { name: /^Filtros/ }).click();

  await page.getByTestId("filtro-salvo").selectOption("");
  await expect(page.getByTestId("estado-indice")).not.toContainText("busca começa em");
});

test("os filtros aparecem no cadastro, em Configurações", async ({ page }) => {
  await entrar(page);
  await page.getByRole("navigation").getByRole("button", { name: "Configurações", exact: true }).first().click();
  await page.getByRole("tab", { name: /Arquivos · filtros/ }).click();

  const cartao = page.getByTestId("config-filtros");
  await expect(cartao).toContainText("Pastas do RH");
  await expect(cartao).toContainText("Recursos Humanos");
  // Sem migration aplicada o cadastro tem de gritar, não ficar mudo.
  await expect(page.getByTestId("filtros-erro")).toHaveCount(0);
});
