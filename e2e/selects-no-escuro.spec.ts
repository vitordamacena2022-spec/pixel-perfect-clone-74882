import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * A lista que abre num <select> é desenhada pelo navegador, não por nós — ela
 * nem existe no DOM, então não dá para medir contraste dentro dela.
 *
 * Quem diz ao navegador em que tema desenhar essa lista é `color-scheme`. Sem
 * ela, o popup era pintado com as cores do tema claro: o fundo escuro vinha do
 * nosso CSS e o texto continuava escuro, e as opções não selecionadas ficavam
 * ilegíveis. Testar `color-scheme` é testar a causa, que é o que dá para testar.
 */

const irParaArquivos = (page: Page) =>
  page.getByRole("navigation").getByRole("button", { name: "Arquivos", exact: true }).first().click();

const escurecer = async (page: Page) => {
  await page.getByRole("button", { name: /tema escuro/i }).click();
  await page.waitForTimeout(300);
};

test("no tema escuro o navegador é avisado de que está escuro", async ({ page }) => {
  await entrar(page);
  await escurecer(page);

  const esquema = await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
  expect(esquema, "sem isto a lista do select abre com texto escuro sobre fundo escuro").toContain("dark");
});

test("os filtros de Arquivos usam os campos do sistema, não os do navegador", async ({ page }) => {
  await entrar(page);
  await irParaArquivos(page);
  await escurecer(page);
  await page.getByRole("button", { name: /^Filtros/ }).click();

  // Campo sem classe nenhuma fica com o desenho padrão do navegador — fundo
  // branco no meio de uma tela escura. Aqui todos têm de vir dos tokens.
  const claros = await page.evaluate(() => {
    const campos = Array.from(document.querySelectorAll("select, input:not([type=file]):not([type=checkbox])"));
    return campos
      .filter((el) => (el as HTMLElement).offsetParent !== null)
      .map((el) => ({ tag: el.tagName, bg: getComputedStyle(el).backgroundColor }))
      .filter(({ bg }) => {
        const [r, g, b] = (bg.match(/[\d.]+/g) || ["0", "0", "0"]).slice(0, 3).map(Number);
        return (r + g + b) / 3 > 200; // quase branco
      });
  });

  expect(claros, `campos com fundo claro no tema escuro: ${JSON.stringify(claros)}`).toHaveLength(0);
});
