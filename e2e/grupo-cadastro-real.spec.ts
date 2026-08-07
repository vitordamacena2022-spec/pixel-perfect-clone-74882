import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * O sumiço das empresas agrupadas, com o formato do cadastro REAL.
 *
 * `grupo-nao-some.spec.ts` não reproduziu o relato, e o fixture explicava por
 * quê: duas empresas, nomes distintos, uma no grupo. O cadastro de verdade é
 * outra coisa — oito empresas, TRÊS com o nome exatamente igual ("The Best"),
 * quatro no mesmo grupo, e o grupo com o MESMO nome de uma das empresas
 * ("Passos"). Forma boa demais não observa defeito de lista.
 *
 * Medido no banco de produção pelo usuário: as oito linhas estão lá, com o
 * grupo_id certo. Nada foi apagado — então o que quer que aconteça é de
 * exibição, não de dado.
 */

const GRUPO_PASSOS = "60000000-0000-4000-8000-0000000000aa";

const empresa = (n: number, nome: string, grupo: string | null) => ({
  id: `10000000-0000-4000-8000-0000000000${String(n).padStart(2, "0")}`,
  nome, cidade: "Jaciara", uf: "MT",
  j_sem: 8, j_sex: 8, j_sab: 4, tol: 10,
  corpus: false, carnaval: false,
  feriados_extras: [], setores: [], ocorrencias: [],
  grupo_id: grupo,
  created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
});

// Espelha a consulta que o usuário rodou em produção.
const CADASTRO_REAL = {
  gruposExtras: [{ id: GRUPO_PASSOS, nome: "Passos", created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" }],
  empresasExtras: [
    empresa(11, "Passos", GRUPO_PASSOS),
    empresa(12, "The Best", GRUPO_PASSOS),
    empresa(13, "The Best", GRUPO_PASSOS),
    empresa(14, "The Best", GRUPO_PASSOS),
    empresa(15, "Agrovetor", null),
    empresa(16, "El Shaday", null),
    empresa(17, "Lucky Star", null),
    empresa(18, "Zap Gás", null),
  ],
};

const irParaEmpresas = (page: Page) =>
  page.getByRole("navigation").getByRole("button", { name: "Empresas", exact: true }).first().click();

const cartoes = (page: Page) => page.locator("section header button[aria-expanded]");

test("as quatro empresas do grupo continuam na lista", async ({ page }) => {
  test.slow();
  await entrar(page, CADASTRO_REAL);
  await irParaEmpresas(page);

  const nomes = await cartoes(page).allInnerTexts();
  const texto = nomes.join(" · ");

  // Três "The Best" são três cartões, e não um. Se a lista colapsasse
  // homônimas, seria exatamente este o sintoma relatado.
  const quantasTheBest = nomes.filter((n) => /The Best/i.test(n)).length;
  expect(quantasTheBest, "as três homônimas precisam aparecer as três").toBe(3);

  expect(texto).toContain("Passos");
  for (const solta of ["Agrovetor", "El Shaday", "Lucky Star", "Zap Gás"]) {
    expect(texto, `${solta} não tem grupo e não pode sumir`).toContain(solta);
  }

  // 8 do cadastro real + as 2 do fixture.
  expect(nomes.length, "nenhum cartão pode desaparecer").toBe(10);
});

test("o cabeçalho do grupo aparece uma vez só, e não engole os cartões", async ({ page }) => {
  test.slow();
  await entrar(page, CADASTRO_REAL);
  await irParaEmpresas(page);
  // Agrupar passou a ser opcional e começa desligado: reordenar sem avisar foi
  // lido como perda de dado. Este teste é sobre o modo agrupado, então liga.
  await page.getByTestId("alternar-agrupar").click();

  const cartao = page.getByTestId(`grupo-card-${GRUPO_PASSOS}`);
  await expect(cartao).toHaveCount(1);

  // As quatro ficam DENTRO do cartão do grupo, inclusive as três homônimas.
  await expect(cartao.getByRole("button", { name: /The Best/i })).toHaveCount(3);
  await expect(cartao.getByRole("button", { name: /^Passos/i }).first()).toBeVisible();

  // E as soltas continuam fora dele, na lista principal.
  for (const solta of ["Agrovetor", "El Shaday", "Lucky Star", "Zap Gás"]) {
    await expect(cartao.getByRole("button", { name: new RegExp(solta, "i") }), `${solta} não é do grupo`)
      .toHaveCount(0);
    await expect(page.getByRole("button", { name: new RegExp(solta, "i") }).first()).toBeVisible();
  }

  // Fechado, o cartão precisa dizer o que tem dentro — senão a pessoa teria de
  // abrir cada grupo para lembrar quantas empresas ele reúne. O `CardRecolhivel`
  // só mostra o resumo quando está recolhido, por isso o fecho aqui.
  await cartao.locator("header button[aria-expanded]").first().click();
  await expect(cartao).toContainText("4 empresas");
});
