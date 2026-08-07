import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * Grupos de empresa e situação do funcionário.
 *
 * Os dois nasceram do cadastro real: quatro empresas do mesmo dono espalhadas
 * numa lista ordenada por nome, e nenhuma forma de tirar um desligado dos
 * seletores sem excluí-lo — o que arrancaria a pessoa das fichas antigas, que
 * são documento.
 */

const irPara = (page: Page, tela: string) =>
  page.getByRole("navigation").getByRole("button", { name: tela, exact: true }).first().click();

/** O cartão da empresa é um `section` com um botão de cabeçalho que abre/fecha. */
const cartaoDe = (page: Page, empresa: string) =>
  page.locator("section").filter({ has: page.getByRole("button", { name: new RegExp(empresa, "i") }) }).first();

async function abrirGaveta(page: Page, empresa: string) {
  await irPara(page, "Empresas");
  await page.getByRole("button", { name: new RegExp(empresa, "i") }).first().click();
}

test("agrupado, o grupo é uma entrada só com as empresas dentro", async ({ page }) => {
  await entrar(page);
  await irPara(page, "Empresas");
  // Agrupar é opcional desde que reordenar sem avisar foi lido como sumiço de
  // empresa. O cartão do grupo só existe no modo agrupado.
  await page.getByTestId("alternar-agrupar").click();

  const cartao = page.getByTestId("grupo-card-50000000-0000-4000-8000-000000000001");
  await expect(cartao).toBeVisible();
  await expect(cartao).toContainText("Grupo Aurora");
  // Dentro, e não ao lado: era o pedido do escritório — ver o grupo fechado e
  // abrir para achar as empresas, em vez de oito cartões soltos na tela.
  await expect(cartao.getByRole("button", { name: /Aurora Alimentos/i }).first()).toBeVisible();
});

/*
 * "empresa com grupo vem antes da que não tem" morava aqui e foi removido.
 *
 * Ele comparava Aurora (com grupo) e Boa Safra (sem), e Aurora vem antes no
 * alfabeto de qualquer jeito — passava com e sem o agrupamento ligado. Nunca
 * provou a regra que dizia provar; só parecia cobertura.
 *
 * `agrupar-e-opcional.spec.ts` cobre isso de verdade, com uma empresa cujo
 * nome cai DEPOIS da que não tem grupo: aí a ordem só muda se o agrupamento
 * estiver fazendo alguma coisa.
 */

test("funcionário inativo some do seletor de lançamento", async ({ page }) => {
  await entrar(page);
  await irPara(page, "Lançar ponto");
  await page.getByRole("button", { name: /criar ficha/i }).click();

  // O passo "Identificação" já nasce recolhido num resumo; os seletores ficam
  // atrás do "Editar". Sem isto a lista viria vazia e o teste passaria por não
  // achar nada — que é o pior jeito de passar.
  await page.getByRole("button", { name: /^Editar$/ }).first().click();
  await expect(page.locator("select").first()).toBeVisible({ timeout: 15_000 });

  const opcoes = (await page.locator("select option").allTextContents()).join(" · ");
  expect(opcoes.length, "o formulário precisa ter carregado").toBeGreaterThan(0);
  expect(opcoes, "Eurides está inativo — não pode aparecer para lançar ponto").not.toContain("Eurides");
  expect(opcoes, "os ativos continuam").toContain("Alzira");
});

test("inativo continua no cadastro, com a situação à mostra", async ({ page }) => {
  await entrar(page);
  await abrirGaveta(page, "Aurora Alimentos");

  // Não sumiu do gaveteiro: inativo é arquivar, não excluir.
  await expect(cartaoDe(page, "Aurora Alimentos")).toContainText("Eurides Tavares");
});

test("o formulário do funcionário tem situação, admissão e demissão", async ({ page }) => {
  await entrar(page);
  await abrirGaveta(page, "Aurora Alimentos");
  await page.getByText("Eurides Tavares").first().click();

  await expect(page.getByTestId("func-status")).toHaveValue("inativo");
  await expect(page.getByTestId("func-admissao")).toHaveValue("2024-03-01");
  await expect(page.getByTestId("func-demissao")).toHaveValue("2026-06-30");
});

/*
 * A contrapartida do teste acima. Sumir do lançamento é o objetivo do F3;
 * sumir do recibo era uma regressão dele — e justamente no caso que motiva
 * marcar alguém como inativo, que é a rescisão.
 *
 * O campo de nome livre só aparece quando a empresa tem ZERO nomes, então numa
 * empresa com gente o desligado não tinha caminho nenhum.
 */
test("desligado continua podendo receber recibo, com a situação à mostra", async ({ page }) => {
  await entrar(page);
  await irPara(page, "Recibos");
  await page.getByRole("combobox").first().selectOption({ label: "Aurora Alimentos" });

  const seletor = page.locator(".fld", { hasText: "Funcionário" }).locator("select");
  const opcoes = (await seletor.locator("option").allTextContents()).join(" · ");
  expect(opcoes, "o desligado precisa do último recibo").toContain("Eurides");
  expect(opcoes, "e quem escolhe tem de ver que ele está desligado").toContain("Eurides Tavares (inativo)");

  // Não é só listar: tem de dar para emitir. A prévia é o que vira PDF.
  await seletor.selectOption("Eurides Tavares");
  await expect(page.locator(".rec-paper")).toContainText("Eurides Tavares");
});

test("dá para criar um grupo sem sair do editor da empresa", async ({ page }) => {
  const criados: string[] = [];
  page.on("request", (r) => {
    if (/\/rest\/v1\/grupos/.test(r.url()) && r.method() !== "GET") {
      try {
        const c = JSON.parse(r.postData() || "{}");
        const linha = Array.isArray(c) ? c[0] : c;
        if (linha?.nome) criados.push(linha.nome);
      } catch { /* corpo não-JSON */ }
    }
  });

  await entrar(page);
  await irPara(page, "Empresas");
  await page.getByRole("button", { name: /nova empresa/i }).first().click();
  await page.locator(".fld", { hasText: "Nome da empresa" }).locator("input").first().fill("Nova Cliente ME");

  // Cadastrar grupo é raro e sempre acontece no meio de outra tarefa: mandar a
  // pessoa a outra tela para voltar depois é o caminho de perder o que ela
  // estava fazendo.
  await page.getByTestId("empresa-grupo").selectOption("__novo");
  await page.getByTestId("grupo-novo-nome").fill("  Grupo   Passos ");
  await page.getByTestId("grupo-novo-criar").click();

  await expect.poll(() => criados, { timeout: 15_000 }).not.toHaveLength(0);
  expect(criados[criados.length - 1], "o nome vai limpo para o banco").toBe("Grupo Passos");
  // E já fica selecionado, sem a pessoa ter de procurar de novo.
  await expect(page.getByTestId("empresa-grupo")).not.toHaveValue("");
});
