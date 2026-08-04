import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * O recibo calcula extras por minuto — o valor do minuto é a base da conta —
 * mas o aviso chega ao escritório em horas ("doze e meia de extra"). A
 * conversão ficava na cabeça de quem digita, com o salário do outro lado.
 *
 * Agora os dois campos editam o mesmo número.
 */

async function abrirExtrasDoRecibo(page: Page) {
  await page.getByRole("navigation").getByRole("button", { name: "Recibos", exact: true }).first().click();
  await page.getByRole("combobox").first().selectOption({ label: "Aurora Alimentos" });
  await page.locator(".fld", { hasText: "Funcionário" }).locator("select").selectOption({ label: "Alzira Nogueira" });

  await page.locator("label.rec-chk", { hasText: /Incluir extras/ }).locator("input").check();
  await page.locator("summary", { hasText: "Ajustes avançados" }).click();
}

const hm = (page: Page, campo: string) => page.getByTestId(`${campo}-hm`);
const minutos = (page: Page, campo: string) => page.getByTestId(`${campo}-min`);

test("horas digitadas viram minutos no campo ao lado", async ({ page }) => {
  await entrar(page);
  await abrirExtrasDoRecibo(page);

  await hm(page, "ex50").fill("12:30");
  await expect(minutos(page, "ex50"), "12:30 é 750 minutos").toHaveValue("750");

  // A outra forma de escrever a mesma coisa.
  await hm(page, "ex100").fill("1,5");
  await expect(minutos(page, "ex100")).toHaveValue("90");
});

test("minutos digitados viram horas no campo ao lado", async ({ page }) => {
  await entrar(page);
  await abrirExtrasDoRecibo(page);

  await minutos(page, "ex50").fill("750");
  await minutos(page, "ex100").click();
  await expect(hm(page, "ex50")).toHaveValue("12:30");
});

test("o resumo do recibo mostra as horas, não só os minutos", async ({ page }) => {
  await entrar(page);
  await abrirExtrasDoRecibo(page);

  await hm(page, "ex50").fill("12:30");

  // O resumo é o que fica visível sem abrir os ajustes avançados.
  const resumo = page.locator(".rec-mini").first();
  await expect(resumo).toContainText("12:30");
  await expect(resumo, "o minuto continua à vista — é a base da conta").toContainText("750 min");
});

test("extra acima de 24 horas é aceito — é duração, não hora do relógio", async ({ page }) => {
  await entrar(page);
  await abrirExtrasDoRecibo(page);

  await hm(page, "ex50").fill("30:00");
  await expect(minutos(page, "ex50")).toHaveValue("1800");
});
