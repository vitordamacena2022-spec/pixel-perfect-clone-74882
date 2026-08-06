import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * Calculadora avulsa de horas extras e DSR.
 *
 * Responde a pergunta de balcão — "quanto dá 10h de extra em cima de 2.200?" —
 * sem exigir empresa cadastrada, funcionário cadastrado nem recibo aberto.
 *
 * As contas são as MESMAS do recibo (`lib/ponto/folha.ts`), e é por isso que os
 * números daqui e os do documento assinado não podem divergir.
 */

async function abrirCalculadora(page: Page) {
  await page.getByRole("navigation").getByRole("button", { name: "Recibos", exact: true }).first().click();
  await page.getByTestId("calc-folha").locator("summary").click();
}

test("calcula extras e DSR só com o salário digitado", async ({ page }) => {
  await entrar(page);
  await abrirCalculadora(page);

  // Nenhuma empresa escolhida, nenhum funcionário: é esse o ponto.
  await page.getByTestId("calc-salario").fill("2200");
  await page.getByTestId("calc-jornada").fill("220");
  await page.getByTestId("calc-dias-uteis").fill("22");
  await page.getByTestId("calc-dias-desc").fill("4");

  // 10 horas a 50% e 2 horas a 100%, digitadas em horas.
  await page.getByTestId("calc-ex50-hm").fill("10:00");
  await page.getByTestId("calc-ex100-hm").fill("2:00");

  // Conferência à mão: hora = 2200/220 = 10,00
  //   600 min × (10/60 × 1,5) = 150,00
  //   120 min × (10/60 × 2,0) =  40,00
  //   DSR = (190 ÷ 22) × 4    =  34,55
  await expect(page.getByTestId("calc-hora")).toHaveValue(/10,0000/);
  await expect(page.getByTestId("calc-v50")).toContainText("150,00");
  await expect(page.getByTestId("calc-v100")).toContainText("40,00");
  await expect(page.getByTestId("calc-dsr")).toContainText("34,55");
  await expect(page.getByTestId("calc-total")).toContainText("224,55");
});

test("a tela deixa claro que se digita em horas", async ({ page }) => {
  await entrar(page);
  await abrirCalculadora(page);

  const calc = page.getByTestId("calc-folha");
  // O escritório é avisado em horas, quase nunca em minutos. Se a tela não
  // disser qual campo é qual, a pessoa digita 10 achando que são 10 horas num
  // campo que espera minutos — e o recibo sai com 10 minutos de extra.
  await expect(calc).toContainText("As horas extras se informam em horas");
  await expect(calc.getByText("horas", { exact: true }).first()).toBeVisible();
  await expect(calc.getByText("minutos", { exact: true }).first()).toBeVisible();
  await expect(calc).toContainText("10h30");
});

test("o resultado mostra as horas, não só os minutos", async ({ page }) => {
  await entrar(page);
  await abrirCalculadora(page);

  await page.getByTestId("calc-salario").fill("2200");
  await page.getByTestId("calc-ex50-hm").fill("10:00");

  // A conta é por minuto; a conferência é em horas.
  await expect(page.getByTestId("calc-resultado")).toContainText("10:00");
  await expect(page.getByTestId("calc-resultado")).toContainText("600 min");
});

test("sem salário não inventa número", async ({ page }) => {
  await entrar(page);
  await abrirCalculadora(page);

  await expect(page.getByTestId("calc-resultado")).toHaveCount(0);
  await expect(page.getByTestId("calc-folha")).toContainText("Informe o salário");
});

test("avisa que a fórmula do DSR é provisória", async ({ page }) => {
  await entrar(page);
  await abrirCalculadora(page);
  await page.getByTestId("calc-salario").fill("2200");

  // O sistema marca DSR_FORMULA_OFICIAL como false desde antes desta tela.
  // Enquanto marcar, a tela tem de dizer.
  await expect(page.getByTestId("calc-folha")).toContainText("provisória");
});

test("limpar devolve tudo ao estado inicial", async ({ page }) => {
  await entrar(page);
  await abrirCalculadora(page);

  await page.getByTestId("calc-salario").fill("5000");
  await page.getByTestId("calc-ex50-hm").fill("8:00");
  await page.getByRole("button", { name: /limpar/i }).first().click();

  await expect(page.getByTestId("calc-salario")).toHaveValue("");
  await expect(page.getByTestId("calc-ex50-min")).toHaveValue("0");
});
