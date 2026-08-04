import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * O recibo não pode chutar a empresa.
 *
 * `empresas.find(...) || empresas[0]` fazia a tela assumir a primeira empresa
 * da lista quando nenhuma tinha sido escolhida: os funcionários dela apareciam
 * no seletor, e o nome e a cidade dela iam para o papel assinado. A guarda
 * "selecione a empresa" nunca disparava, porque `emp` era sempre verdadeiro.
 *
 * Estes testes só existem porque o harness passou a ter DUAS empresas. Com uma
 * só, o fallback acerta sempre e o defeito é invisível por construção.
 */

const irParaRecibos = (page: Page) =>
  page.getByRole("navigation").getByRole("button", { name: "Recibos", exact: true }).first().click();

const seletorEmpresa = (page: Page) => page.getByRole("combobox").first();
const seletorFuncionario = (page: Page) => page.locator(".fld", { hasText: "Funcionário" }).locator("select");

test("sem empresa escolhida, o recibo não empresta a primeira da lista", async ({ page }) => {
  await entrar(page);
  await irParaRecibos(page);

  // Ninguém escolheu empresa: nenhum funcionário de nenhuma empresa pode vazar
  // para o seletor.
  const nomes = await seletorFuncionario(page).locator("option").allTextContents();
  expect(nomes.join(" "), "funcionário da Aurora não pode aparecer sem a Aurora escolhida").not.toContain("Alzira");
  expect(nomes.join(" ")).not.toContain("Dorival");

  await expect(page.locator(".rec-form-reason")).toContainText("selecione a empresa");
});

test("cada empresa mostra só os seus funcionários", async ({ page }) => {
  await entrar(page);
  await irParaRecibos(page);

  await seletorEmpresa(page).selectOption({ label: "Boa Safra Transportes" });
  let nomes = (await seletorFuncionario(page).locator("option").allTextContents()).join(" ");
  expect(nomes).toContain("Dorival");
  expect(nomes, "funcionário da outra empresa não pertence a esta lista").not.toContain("Alzira");

  await seletorEmpresa(page).selectOption({ label: "Aurora Alimentos" });
  nomes = (await seletorFuncionario(page).locator("option").allTextContents()).join(" ");
  expect(nomes).toContain("Alzira");
  expect(nomes).not.toContain("Dorival");
});

test("a cidade do recibo é a da empresa escolhida", async ({ page }) => {
  await entrar(page);
  await irParaRecibos(page);

  await seletorEmpresa(page).selectOption({ label: "Boa Safra Transportes" });
  await seletorFuncionario(page).selectOption({ label: "Dorival Prates" });

  // A prévia é o que vira PDF. Rondonópolis é da Boa Safra; Cuiabá é da Aurora,
  // que era a empresa que o fallback emprestava.
  const previa = page.locator(".rec-paper");
  await expect(previa).toContainText("Boa Safra Transportes");
  await expect(previa).not.toContainText("Cuiabá");
});
