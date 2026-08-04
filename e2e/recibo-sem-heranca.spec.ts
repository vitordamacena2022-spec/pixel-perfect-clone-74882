import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * O recibo não pode herdar dinheiro do recibo anterior.
 *
 * O estado do recibo tem 25 campos. Trocar de funcionário ou de empresa
 * atualizava só alguns e deixava os outros para trás — entre eles comissão,
 * descontos e salário. O recibo do próximo funcionário saía com a comissão do
 * anterior, que é erro no documento que ele assina.
 *
 * Estes testes travam os três caminhos por onde a troca acontece.
 */

async function irParaRecibos(page: Page) {
  await page.getByRole("navigation").getByRole("button", { name: "Recibos", exact: true }).first().click();
  await page.getByRole("combobox").first().selectOption({ label: "Aurora Alimentos" });
}

const campoSalario = (page: Page) => page.locator(".fld", { hasText: "Salário fixo (R$)" }).locator("input");
const campoComissao = (page: Page) => page.locator(".fld", { hasText: "Comissão (R$)" }).locator("input");
const seletorFuncionario = (page: Page) =>
  page.locator(".fld", { hasText: "Funcionário" }).locator("select");

test("trocar de funcionário não carrega a comissão do anterior", async ({ page }) => {
  await entrar(page);
  await irParaRecibos(page);

  await seletorFuncionario(page).selectOption({ label: "Alzira Nogueira" });
  await expect(campoSalario(page)).toHaveValue("2400");

  await campoComissao(page).fill("500");
  await expect(campoComissao(page)).toHaveValue("500");

  // Troca de pessoa: a comissão era de quem saiu, não de quem entrou.
  await seletorFuncionario(page).selectOption({ label: "Benedito Rocha" });
  await expect(campoComissao(page), "comissão do anterior não pode atravessar").toHaveValue("");
  await expect(campoSalario(page)).toHaveValue("3100");
});

test("funcionário sem salário cadastrado não herda o salário do anterior", async ({ page }) => {
  await entrar(page);
  await irParaRecibos(page);

  await seletorFuncionario(page).selectOption({ label: "Benedito Rocha" });
  await expect(campoSalario(page)).toHaveValue("3100");

  // Carla não tem salário na fixture. O campo tem de ficar vazio — antes ficava
  // com 3100, e o recibo dela sairia com o salário do Benedito.
  await seletorFuncionario(page).selectOption({ label: "Carla Menezes" });
  await expect(campoSalario(page), "salário do anterior não pode atravessar").toHaveValue("");
});

test("trocar de empresa limpa os valores da pessoa", async ({ page }) => {
  await entrar(page);
  await irParaRecibos(page);

  await seletorFuncionario(page).selectOption({ label: "Alzira Nogueira" });
  await campoComissao(page).fill("750");
  await expect(campoSalario(page)).toHaveValue("2400");

  // Voltar para "— selecione —" é troca de empresa como qualquer outra.
  await page.getByRole("combobox").first().selectOption("");
  await expect(campoComissao(page)).toHaveValue("");
  await expect(campoSalario(page)).toHaveValue("");
});
