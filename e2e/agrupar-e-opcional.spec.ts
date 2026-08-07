import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * Agrupar reordena — e reordenar sem avisar foi lido como perda de dado.
 *
 * O escritório anexou quatro empresas a um grupo e relatou que elas "sumiram".
 * Medido no banco: as gravações chegaram, com carimbo de hora batendo com os
 * cliques. Nada se perdeu. As quatro tinham saído do lugar alfabético e subido
 * para o topo, sob o cabeçalho do grupo, e quem conhece a lista pela posição
 * não as encontrou.
 *
 * Daí o botão, e daí ele começar DESLIGADO: nada muda de lugar sem alguém
 * mandar. A etiqueta de grupo fica no cartão nos dois modos, para a informação
 * não morar só na ordem — que é justamente o que se pode desligar.
 */

const irParaEmpresas = (page: Page) =>
  page.getByRole("navigation").getByRole("button", { name: "Empresas", exact: true }).first().click();

const nomes = (page: Page) => page.locator("section header button[aria-expanded]").allInnerTexts();
const botao = (page: Page) => page.getByTestId("alternar-agrupar");

// Aurora tem grupo no fixture; Boa Safra não. Em ordem alfabética Aurora vem
// primeiro, então agrupar não muda nada aqui — por isso o teste usa uma
// empresa nova cujo nome cai DEPOIS de Boa Safra.
const ZURIQUE = {
  id: "10000000-0000-4000-8000-0000000000zz".replace("zz", "91"),
  nome: "Zurique Peças", cidade: "Cuiabá", uf: "MT",
  j_sem: 8, j_sex: 8, j_sab: 4, tol: 10,
  corpus: false, carnaval: false,
  feriados_extras: [], setores: [], ocorrencias: [],
  grupo_id: "50000000-0000-4000-8000-000000000001",
  created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
};

test("a lista começa em ordem alfabética, sem reordenar sozinha", async ({ page }) => {
  await entrar(page, { empresasExtras: [ZURIQUE] });
  await irParaEmpresas(page);

  const lista = await nomes(page);
  const iBoa = lista.findIndex((n) => /Boa Safra/i.test(n));
  const iZurique = lista.findIndex((n) => /Zurique/i.test(n));

  expect(iZurique, "Zurique tem grupo, mas nada pode saltar de lugar por padrão")
    .toBeGreaterThan(iBoa);
  await expect(botao(page)).toHaveAttribute("aria-pressed", "false");
});

test("ligar o botão junta as do mesmo grupo, e desligar devolve a ordem", async ({ page }) => {
  await entrar(page, { empresasExtras: [ZURIQUE] });
  await irParaEmpresas(page);

  await botao(page).click();
  await expect(botao(page)).toHaveAttribute("aria-pressed", "true");

  let lista = await nomes(page);
  let iBoa = lista.findIndex((n) => /Boa Safra/i.test(n));
  let iZurique = lista.findIndex((n) => /Zurique/i.test(n));
  expect(iZurique, "agrupado, a do grupo sobe acima da que não tem").toBeLessThan(iBoa);

  await botao(page).click();
  lista = await nomes(page);
  iBoa = lista.findIndex((n) => /Boa Safra/i.test(n));
  iZurique = lista.findIndex((n) => /Zurique/i.test(n));
  expect(iZurique, "desligado, volta para o lugar alfabético").toBeGreaterThan(iBoa);
});

test("a escolha sobrevive ao recarregar", async ({ page }) => {
  test.slow();
  await entrar(page, { empresasExtras: [ZURIQUE] });
  await irParaEmpresas(page);
  await botao(page).click();

  await page.reload();
  await expect(page.locator(".cp-app")).toHaveAttribute("data-carregando", "false", { timeout: 30_000 });
  await irParaEmpresas(page);

  await expect(botao(page), "quem ligou não quer religar todo dia").toHaveAttribute("aria-pressed", "true");
});

test("a etiqueta do grupo aparece no cartão mesmo com o agrupamento desligado", async ({ page }) => {
  await entrar(page, { empresasExtras: [ZURIQUE] });
  await irParaEmpresas(page);

  // Sem isto, com o botão desligado não haveria nenhuma forma de saber que
  // Aurora e Zurique são do mesmo dono: a informação existiria só na ordem.
  await expect(botao(page)).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId(`grupo-tag-${ZURIQUE.id}`)).toContainText("Grupo Aurora");
});

test("sem nenhum grupo cadastrado, o botão nem aparece", async ({ page }) => {
  await entrar(page);
  await page.route("**/rest/v1/grupos**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await page.reload();
  await expect(page.locator(".cp-app")).toHaveAttribute("data-carregando", "false", { timeout: 30_000 });
  await irParaEmpresas(page);

  await expect(botao(page), "botão que não faz nada só ocupa espaço").toHaveCount(0);
});
