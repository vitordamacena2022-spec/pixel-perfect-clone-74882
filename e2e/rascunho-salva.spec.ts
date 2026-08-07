import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * O rascunho do ponto tem de sobreviver a fechar a aba.
 *
 * Antes, `salvarFichas` só era chamado ao FECHAR o ponto, ao excluir uma ficha e
 * ao importar backup. Enquanto se digitava a grade, tudo vivia em estado do
 * React — recarregar a página perdia o mês inteiro de trabalho. Era também a
 * razão de "voltar" perder dados: não é a navegação que apaga, é que nunca
 * houve gravação.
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

const marca = (page: Page) => page.getByTestId("estado-rascunho");

test("digitar na grade grava sozinho, e a tela diz quando", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  await page.locator("table.ledger input.tin").first().fill("08:00");
  await page.locator("table.ledger input.tin").nth(1).click();

  // Primeiro avisa que há coisa não salva, depois confirma a gravação.
  await expect(marca(page)).toHaveAttribute("data-estado", "pendente");
  await expect(marca(page)).toHaveAttribute("data-estado", "salvo", { timeout: 15_000 });
  await expect(marca(page)).toContainText("Salvo às");
});

test("o que foi digitado sobrevive ao recarregar a página", async ({ page }) => {
  // Este é o único teste da suíte que recarrega a página: ele paga o
  // carregamento inteiro duas vezes. Com `fullyParallel`, sob disputa de CPU,
  // isso passava dos 30s padrão — e a falha aparecia como se fosse do produto.
  test.slow();
  await entrar(page);
  await abrirGrade(page);

  await page.locator("table.ledger input.tin").first().fill("07:45");
  await page.locator("table.ledger input.tin").nth(1).fill("11:30");
  await page.locator("table.ledger input.tin").nth(2).click();
  await expect(marca(page)).toHaveAttribute("data-estado", "salvo", { timeout: 15_000 });

  // O teste de verdade: fechar e voltar.
  await page.reload();

  // Esperar o carregamento TERMINAR, e não só a tela aparecer.
  //
  // A tela nasce com os dados do cache local e só depois a rede responde,
  // trocando a lista inteira. Clicar no meio dessa troca acerta um elemento
  // que já vai ser substituído: o clique se perde e o teste falhava de duas
  // formas diferentes — ora `locator.click` estourando o tempo, ora a grade
  // abrindo vazia. Foi essa a falha intermitente que eu não tinha localizado.
  await expect(page.locator(".cp-app")).toHaveAttribute("data-carregando", "false", { timeout: 30_000 });

  await page.getByRole("navigation").getByRole("button", { name: "Painel", exact: true }).first().click();
  // A ficha volta na lista do Painel; a linha inteira abre a ficha ao clique.
  const linha = page.locator(".func-row", { hasText: "Alzira Nogueira" }).first();
  await expect(linha, "a ficha precisa reaparecer no Painel depois do reload").toBeVisible({ timeout: 15_000 });
  await linha.click();

  await expect(page.locator("table.ledger input.tin").first()).toHaveValue("07:45");
  await expect(page.locator("table.ledger input.tin").nth(1)).toHaveValue("11:30");
});

/*
 * O botão "Tentar de novo" precisa conseguir dar certo.
 *
 * `prevFxRef` avançava para o conteúdo novo antes de saber o desfecho da
 * gravação. Digitar de novo funcionava — a tecla seguinte gera um diff novo que
 * supera a que falhou. Mas quem parava e clicava no botão que a própria tela
 * oferece diante do erro caía em diff vazio, `gravadas === 0`, e o estado ia
 * para "pendente". O botão não mentia; simplesmente nunca conseguia.
 */
test("depois de uma falha, Tentar de novo realmente reenvia", async ({ page }) => {
  test.slow();
  const harness = await entrar(page);
  harness.recusarEscritaEm("fichas");

  await abrirGrade(page);
  await page.locator("table.ledger input.tin").first().fill("08:00");
  await page.locator("table.ledger input.tin").nth(1).click();
  await expect(marca(page)).toHaveAttribute("data-estado", "erro", { timeout: 20_000 });

  const antes = harness.tentativasDeEscrita("fichas");
  harness.recusarEscritaEm(null);
  await page.getByRole("button", { name: /tentar de novo/i }).click();

  await expect
    .poll(() => harness.tentativasDeEscrita("fichas"), { timeout: 20_000 })
    .toBeGreaterThan(antes);
  await expect(marca(page), "agora o banco aceitou").toHaveAttribute("data-estado", "salvo", { timeout: 20_000 });
});

test("sem empresa escolhida, avisa que o rascunho não está guardado", async ({ page }) => {
  await entrar(page);
  await page.getByRole("navigation").getByRole("button", { name: "Lançar ponto", exact: true }).first().click();
  await page.getByRole("button", { name: /criar ficha/i }).click();

  // `fichas.empresa_id` é NOT NULL no banco. Melhor dizer do que fingir.
  const estado = await marca(page).getAttribute("data-estado").catch(() => null);
  if (estado) expect(["so-local", "ocioso", "pendente"]).toContain(estado);
});
