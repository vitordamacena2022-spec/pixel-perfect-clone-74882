import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * Pôr uma empresa num grupo não pode fazê-la sumir.
 *
 * Relato do escritório: depois de criar o grupo e anexar as empresas, elas
 * sumiram da lista. Agrupar é organização — nunca deve esconder cliente.
 *
 * O harness só passou a guardar empresas gravadas por causa deste teste: antes,
 * recarregar devolvia o fixture original e o que tinha sido salvo era
 * invisível. Um teste de sumiço sem isso passaria sem provar nada.
 */

const irParaEmpresas = (page: Page) =>
  page.getByRole("navigation").getByRole("button", { name: "Empresas", exact: true }).first().click();

const cartaoDe = (page: Page, empresa: RegExp) =>
  page.locator("section").filter({ has: page.getByRole("button", { name: empresa }) }).first();

async function abrirEditor(page: Page, empresa: RegExp) {
  // O cartão nasce fechado: o conteúdo fica no DOM mas recortado, então
  // `isVisible()` mente. O sinal honesto é o `aria-expanded` do cabeçalho.
  const cab = cartaoDe(page, empresa).locator("header button[aria-expanded]").first();
  if ((await cab.getAttribute("aria-expanded")) !== "true") await cab.click();
  await expect(cab).toHaveAttribute("aria-expanded", "true", { timeout: 15_000 });
  await cartaoDe(page, empresa).getByRole("button", { name: /editar empresa/i }).first().click();
  await expect(page.getByTestId("empresa-grupo")).toBeVisible({ timeout: 15_000 });
}

const nomesNaLista = (page: Page) =>
  page.locator("section header button[aria-expanded]").allInnerTexts();

test("empresa posta num grupo existente continua na lista", async ({ page }) => {
  // Abre editor, seleciona e grava: passa dos 30s padrão sob disputa de CPU
  // com `fullyParallel`. Passa isolado, falha na suíte — flake, não defeito.
  test.slow();
  await entrar(page);
  await irParaEmpresas(page);

  // Boa Safra não tem grupo; Grupo Aurora já existe no cadastro.
  await abrirEditor(page, /Boa Safra/i);
  await page.getByTestId("empresa-grupo").selectOption({ label: "Grupo Aurora" });
  await page.getByRole("button", { name: /salvar empresa/i }).first().click();

  const nomes = (await nomesNaLista(page)).join(" · ");
  expect(nomes, "a empresa agrupada não pode sumir").toContain("Boa Safra");
  expect(nomes, "e a que já estava no grupo também não").toContain("Aurora Alimentos");
});

test("as duas continuam lá depois de recarregar", async ({ page }) => {
  test.slow();
  await entrar(page);
  await irParaEmpresas(page);

  await abrirEditor(page, /Boa Safra/i);
  await page.getByTestId("empresa-grupo").selectOption({ label: "Grupo Aurora" });
  await page.getByRole("button", { name: /salvar empresa/i }).first().click();

  await page.reload();
  await expect(page.locator(".cp-app")).toHaveAttribute("data-carregando", "false", { timeout: 30_000 });
  await irParaEmpresas(page);

  const nomes = (await nomesNaLista(page)).join(" · ");
  expect(nomes, "recarregar não pode engolir a empresa agrupada").toContain("Boa Safra");
  expect(nomes).toContain("Aurora Alimentos");
});

test("empresa posta num grupo NOVO continua na lista", async ({ page }) => {
  test.slow();
  await entrar(page);
  await irParaEmpresas(page);

  await abrirEditor(page, /Boa Safra/i);
  await page.getByTestId("empresa-grupo").selectOption("__novo");
  await page.getByTestId("grupo-novo-nome").fill("Grupo Passos");
  await page.getByTestId("grupo-novo-criar").click();
  await expect(page.getByTestId("empresa-grupo")).not.toHaveValue("", { timeout: 15_000 });
  await page.getByRole("button", { name: /salvar empresa/i }).first().click();

  await page.reload();
  await expect(page.locator(".cp-app")).toHaveAttribute("data-carregando", "false", { timeout: 30_000 });
  await irParaEmpresas(page);

  const nomes = (await nomesNaLista(page)).join(" · ");
  expect(nomes, "grupo recém-criado não pode engolir a empresa").toContain("Boa Safra");
  expect(nomes).toContain("Aurora Alimentos");
});
