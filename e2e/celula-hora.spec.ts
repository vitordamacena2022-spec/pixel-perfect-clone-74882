import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * A célula de hora da grade não tinha limite nenhum: aceitava qualquer texto, de
 * qualquer tamanho. Agora só entra dígito, no máximo quatro — o teto do próprio
 * HH:MM — e o primeiro dígito substitui o horário que estava lá, que é como se
 * corrige um lançamento errado.
 */

async function abrirGrade(page: Page) {
  await page.getByRole("navigation").getByRole("button", { name: "Lançar ponto", exact: true }).first().click();
  await page.getByRole("button", { name: /criar ficha/i }).click();

  const selects = page.locator("select");
  for (let i = 0; i < (await selects.count()); i++) {
    const opts = await selects.nth(i).locator("option").allTextContents();
    const alvo = opts.find((o) => /aurora|alzira/i.test(o));
    if (alvo) await selects.nth(i).selectOption({ label: alvo });
  }
  await page.getByRole("button", { name: /confirmar/i }).first().click();
  await page.getByRole("button", { name: /preencher manualmente/i }).click();
  await expect(page.locator("table.ledger tbody tr").first()).toBeVisible();
}

const celula = (page: Page, i = 0) => page.locator("table.ledger input.tin").nth(i);

test("a célula para no quarto dígito", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  const c = celula(page);
  await c.click();
  await c.pressSequentially("080000");

  // Os dois zeros a mais não entram, e o dois-pontos aparece sozinho.
  await expect(c).toHaveValue("08:00");
});

test("o dígito digitado substitui o horário que estava na célula", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  const c = celula(page);
  await c.click();
  await c.pressSequentially("0800");
  await celula(page, 1).click();
  await expect(c).toHaveValue("08:00");

  // Voltar CLICANDO, que é o caminho de quem corrige um dia solto — e não só por
  // Tab/Enter. É o select() do onFocus que faz o dígito substituir; sem ele o "9"
  // entraria no meio do horário antigo e a célula viraria outra coisa.
  await c.click();
  await c.pressSequentially("9");
  await expect(c).toHaveValue("9");

  await celula(page, 1).click();
  await expect(c, "sair da célula normaliza o dígito solto").toHaveValue("09:00");
});

test("letra digitada não entra na célula", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  const c = celula(page);
  await c.click();
  await c.pressSequentially("as 8h");
  await expect(c).toHaveValue("8");
});
