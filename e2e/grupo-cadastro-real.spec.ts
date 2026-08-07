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

  const cab = page.getByTestId(`grupo-cab-${GRUPO_PASSOS}`);
  await expect(cab).toHaveCount(1);
  await expect(cab).toContainText("4 empresas do mesmo grupo");

  // Agrupar reordena; não pode esconder. As sem grupo vão para o fim.
  const nomes = await cartoes(page).allInnerTexts();
  const iUltimaDoGrupo = nomes.findLastIndex((n) => /The Best/i.test(n));
  const iPrimeiraSolta = nomes.findIndex((n) => /Agrovetor/i.test(n));
  expect(iPrimeiraSolta).toBeGreaterThan(iUltimaDoGrupo);
});
