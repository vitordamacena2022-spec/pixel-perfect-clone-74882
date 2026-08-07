import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * O cadastro não pode dizer que salvou sem ter salvado.
 *
 * `prevEmpRef` guarda o retrato do que o BANCO tem, e ele avançava para o
 * conteúdo novo ANTES de a gravação responder. Duas consequências, e a segunda
 * é pior que a primeira:
 *
 * 1. falhou uma vez, aquela alteração nunca mais era tentada — o diff seguinte
 *    comparava contra um retrato que mentia e não achava diferença nenhuma;
 *
 * 2. o operador reage ao aviso vermelho clicando "Salvar" outra vez, que é a
 *    coisa óbvia a fazer. O conteúdo é idêntico, o diff dá vazio, `falhas`
 *    volta vazio — e o aviso SUMIA. A tentativa de correção era justamente o
 *    que produzia a mentira.
 *
 * Estes testes editam uma empresa QUE JÁ EXISTE, e não criam uma nova. É a
 * diferença entre provar e não provar: "Nova empresa" gera um id novo a cada
 * clique, então o diff nunca fica vazio e o defeito não aparece. A primeira
 * versão destes testes fazia isso e passava com e sem a correção.
 *
 * E só é observável porque o harness sabe recusar gravação — pela interface não
 * há caminho para chegar ao erro.
 */

const irParaEmpresas = (page: Page) =>
  page.getByRole("navigation").getByRole("button", { name: "Empresas", exact: true }).first().click();

const aviso = (page: Page) => page.getByTestId("erro-cadastro");
const campoNome = (page: Page) =>
  page.locator(".fld", { hasText: "Nome da empresa" }).locator("input").first();

/*
 * Abre o editor da Aurora, que já vem cadastrada no harness.
 *
 * Duas armadilhas, as duas custaram tempo:
 *
 * 1. há um "Editar empresa" por empresa na tela, então o botão tem de ser
 *    procurado DENTRO do cartão da Aurora;
 *
 * 2. o cartão nasce FECHADO, e o `CardRecolhivel` recolhe com `grid-rows-[0fr]`
 *    e `overflow-hidden`. O conteúdo continua no DOM com caixa própria, então
 *    `isVisible()` responde `true` e o clique nunca chega — quem recebe o
 *    ponteiro é a `section`. O sinal honesto é o `aria-expanded` do cabeçalho.
 */
const cartaoAurora = (page: Page) =>
  page.locator("section").filter({ has: page.getByRole("button", { name: /Aurora Alimentos/i }) }).first();

async function abrirCartao(page: Page) {
  const cab = cartaoAurora(page).locator("header button[aria-expanded]").first();
  if ((await cab.getAttribute("aria-expanded")) !== "true") await cab.click();
  await expect(cab).toHaveAttribute("aria-expanded", "true", { timeout: 15_000 });
}

async function abrirEditor(page: Page) {
  await abrirCartao(page);
  await cartaoAurora(page).getByRole("button", { name: /editar empresa/i }).first().click();
  await expect(campoNome(page)).toBeVisible({ timeout: 15_000 });
}

async function salvar(page: Page) {
  await page.getByRole("button", { name: /salvar empresa/i }).first().click();
}

test("gravação recusada aparece na tela", async ({ page }) => {
  const harness = await entrar(page);
  harness.recusarEscritaEm("empresas");

  await irParaEmpresas(page);
  await abrirEditor(page);
  await campoNome(page).fill("Aurora Alimentos LTDA");
  await salvar(page);

  await expect(aviso(page), "recusa do banco tem de chegar aos olhos de quem salvou")
    .toBeVisible({ timeout: 15_000 });
  await expect(aviso(page)).toContainText("Aurora Alimentos LTDA");
});

test("tentar de novo não apaga o aviso — e realmente tenta de novo", async ({ page }) => {
  const harness = await entrar(page);
  harness.recusarEscritaEm("empresas");

  await irParaEmpresas(page);
  await abrirEditor(page);
  await campoNome(page).fill("Aurora Alimentos LTDA");
  await salvar(page);
  await expect(aviso(page)).toBeVisible({ timeout: 15_000 });

  const antes = harness.tentativasDeEscrita("empresas");

  // A reação óbvia ao aviso vermelho: salvar de novo. O conteúdo já é o novo,
  // porque o estado local guardou — então nada mudou desde a tentativa que
  // falhou. Aqui é exatamente onde o sistema mentia.
  await abrirEditor(page);
  await expect(campoNome(page), "o editor reabre com o que foi digitado").toHaveValue("Aurora Alimentos LTDA");
  await salvar(page);

  await expect
    .poll(() => harness.tentativasDeEscrita("empresas"), { timeout: 15_000 })
    .toBeGreaterThan(antes);

  // O banco continua recusando, então o aviso continua. Antes da correção ele
  // sumia sem uma única requisição ter saído.
  await expect(aviso(page), "o aviso não pode sumir enquanto o banco recusa").toBeVisible();
});

/*
 * A janela pré-carga, que é a outra metade do mesmo defeito.
 *
 * `salvarEmpresas` simplesmente não fazia nada antes do boot — sem aviso, sem
 * fila. E a janela é larga: `empresas` deixa de ser null com o cache local,
 * muito antes de a rede responder, e a tela de Empresas já renderiza inteira
 * com os botões ativos. Salvar aí e deixar a carga chegar apagava a alteração
 * do estado E do cache, porque a resposta do banco substitui os dois.
 *
 * O segundo `expect` é o que impede a correção ingênua: mandar a lista
 * pendente inteira faria o diff tratar como exclusão tudo o que a carga
 * trouxe e o cache não tinha — apagaria do banco registros que acabaram de
 * chegar. Por isso só o que mudou é enxertado, por id.
 */
test("cadastro salvo antes de a carga terminar não se perde, e não apaga o que chegou", async ({ page }) => {
  test.slow();

  const escritas: string[] = [];
  const exclusoes: string[] = [];
  page.on("request", (r) => {
    if (!/\/rest\/v1\/empresas/.test(r.url())) return;
    if (r.method() === "GET") return;
    if (r.method() === "DELETE") { exclusoes.push(r.url()); return; }
    try {
      const corpo = JSON.parse(r.postData() || "{}");
      const linha = Array.isArray(corpo) ? corpo[0] : corpo;
      if (linha?.nome) escritas.push(linha.nome);
    } catch { /* corpo não-JSON */ }
  });

  /*
   * O atraso vai SÓ nas tabelas do boot.
   *
   * Aplicado a todas, o login espera junto: a tela só fica utilizável quando a
   * carga já terminou, e a janela que este teste existe para observar não chega
   * a acontecer. Antes isso passava por acidente — `grupos` era carregado em
   * SEQUÊNCIA e dobrava o tempo do boot, criando a folga. Tirar `grupos` do
   * caminho crítico (ele pendurado travava o cadastro inteiro) eliminou o
   * acidente e expôs que o teste dependia dele.
   */
  await entrar(page, { atrasoGet: 6000, atrasarSomente: ["empresas", "fichas"] });
  await irParaEmpresas(page);
  await expect(page.locator(".cp-app"), "o teste precisa acontecer ANTES da carga terminar")
    .toHaveAttribute("data-carregando", "true");

  await page.getByRole("button", { name: /nova empresa/i }).first().click();
  await campoNome(page).fill("Empresa Apressada");
  await page.getByRole("button", { name: /salvar empresa/i }).first().click();

  await expect(page.locator(".cp-app")).toHaveAttribute("data-carregando", "false", { timeout: 30_000 });

  await expect.poll(() => escritas, { timeout: 20_000 }).toContain("Empresa Apressada");
  expect(exclusoes, "o que a carga trouxe não pode ser apagado").toHaveLength(0);
  await expect(page.getByRole("button", { name: /Aurora Alimentos/i }).first()).toBeVisible();
});

test("quando o banco volta a aceitar, o aviso some e a alteração chega", async ({ page }) => {
  const harness = await entrar(page);
  harness.recusarEscritaEm("empresas");

  await irParaEmpresas(page);
  await abrirEditor(page);
  await campoNome(page).fill("Aurora Alimentos LTDA");
  await salvar(page);
  await expect(aviso(page)).toBeVisible({ timeout: 15_000 });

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

  harness.recusarEscritaEm(null);

  // Sem a correção do retrato, esta segunda tentativa produziria diff vazio e a
  // alteração nunca mais sairia do navegador.
  await abrirEditor(page);
  await salvar(page);

  await expect.poll(() => gravados, { timeout: 15_000 }).toContain("Aurora Alimentos LTDA");
  await expect(aviso(page), "gravou de verdade: agora sim o aviso sai").toBeHidden({ timeout: 15_000 });
});
