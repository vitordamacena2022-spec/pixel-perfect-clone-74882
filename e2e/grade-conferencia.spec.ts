import { test, expect, type Page } from "@playwright/test";
import { entrar } from "./harness";

/*
 * A grade de conferência depois de tirar a coluna de ocorrência.
 *
 * O que estes testes protegem: a altura da linha não pode voltar a variar com o
 * conteúdo — era o defeito que fazia os dias com aviso ficarem três vezes mais
 * altos que os vizinhos, justamente os dias que pedem atenção.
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

test("a grade não tem mais seletor de ocorrência por linha", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  // A ficha nasce na competência anterior à de hoje, então o número de linhas
  // é o número de dias daquele mês. Fixar 30 fazia o teste passar em abril e
  // quebrar em agosto — o mês vem da tela, não de um número escrito aqui.
  const rotulo = await page.locator(".passo-resumo, .cel-dia").first().textContent();
  const hoje = new Date();
  const mes = hoje.getMonth() === 0 ? 12 : hoje.getMonth();
  const ano = hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear();
  const diasDoMes = new Date(ano, mes, 0).getDate();

  const linhas = page.locator("table.ledger tbody tr");
  await expect(linhas, `competência com ${diasDoMes} dias (${rotulo?.trim()})`).toHaveCount(diasDoMes);
  await expect(page.locator("table.ledger select")).toHaveCount(0);
  await expect(page.locator("table.ledger thead th")).toHaveCount(8);
});

test("a altura da linha é constante, com aviso ou sem", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  // Um par incompleto gera aviso: entrada sem saída.
  await page.locator("table.ledger tbody tr").nth(1).locator("input.tin").first().fill("08:00");
  await page.locator("table.ledger tbody tr").nth(2).locator("input.tin").first().click();
  await expect(page.locator("table.ledger .sinal")).toHaveCount(1);

  const alturas = await page.locator("table.ledger tbody tr").evaluateAll((ls) =>
    ls.map((l) => Math.round(l.getBoundingClientRect().height)),
  );
  expect(new Set(alturas).size, `alturas distintas: ${[...new Set(alturas)].join(", ")}`).toBe(1);
});

test("o menu de ocorrência agrupa pelo efeito e marca o dia", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  const primeira = page.locator("table.ledger tbody tr").first();
  await primeira.hover();
  await primeira.locator(".oc-add").click();

  const menu = page.locator(".menu-oc");
  await expect(menu).toBeVisible();
  // Os grupos saem do efeito na apuração, não de ordem alfabética. Desde as
  // rubricas configuráveis (Configurações → Folha) são estes dois; "Fora do
  // contrato" deixou de ser grupo fixo e virou rubrica como as outras.
  await expect(menu).toContainText("Abona o dia");
  await expect(menu).toContainText("Desconta o dia");

  await menu.getByRole("button", { name: "Férias", exact: true }).click();
  await expect(menu).toBeHidden();
  await expect(primeira.locator(".oc")).toHaveText("Férias");
  // FÉRIAS está em OC_ZERA: as horas previstas do dia vão a zero
  await expect(primeira.locator("td").nth(8)).toHaveText("0:00");
});

test("o campo de hora não tem caixa em repouso, nos dois temas", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  const campo = page.locator("table.ledger input.tin").first();
  const transparente = (c: string) => c === "transparent" || /rgba\(.*,\s*0\)$/.test(c);

  for (const tema of ["claro", "escuro"] as const) {
    if (tema === "escuro") {
      // O tema mora na classe `dark` do <html>; trocar só o data-theme não pinta.
      await page.getByRole("button", { name: /tema escuro/i }).click();
      await page.waitForTimeout(200);
    }

    const s = await campo.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { borda: cs.borderTopColor, fundo: cs.backgroundColor };
    });
    expect(transparente(s.borda), `${tema}: borda ${s.borda}`).toBe(true);
    expect(transparente(s.fundo), `${tema}: fundo ${s.fundo}`).toBe(true);
  }

  // E volta a aparecer no foco, senão ninguém sabe onde está digitando.
  // A borda tem transition de .14s: medir no instante do focus() pega o valor
  // interpolado, ainda transparente. Daí a espera.
  await campo.focus();
  await page.waitForTimeout(300);
  const focado = await campo.evaluate((el) => ({
    borda: getComputedStyle(el).borderTopColor,
    ehOAtivo: document.activeElement === el,
  }));
  expect(focado.ehOAtivo, "o campo precisa estar em foco para a medição valer").toBe(true);
  expect(transparente(focado.borda), `foco: ${focado.borda}`).toBe(false);
});

test("a barra de totais continua legível no tema escuro", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);
  await page.locator("table.ledger input.tin").first().fill("08:00");

  await page.getByRole("button", { name: /tema escuro/i }).click();
  await page.waitForTimeout(300);

  // Contraste medido do rótulo dentro da barra contra o fundo dela.
  const r = await page.evaluate(() => {
    const barra = document.querySelector(".sticky") as HTMLElement;
    if (!barra) return null;
    const rotulo = barra.querySelector(".lbl") as HTMLElement;
    if (!rotulo) return null;
    const rgb = (s: string) => s.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const lum = (c: number[]) => {
      const [r, g, b] = c.map((v) => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    // o fundo é translúcido: compõe sobre a superfície da página
    const fundoPagina = rgb(getComputedStyle(document.body).backgroundColor);
    const cs = getComputedStyle(barra).backgroundColor;
    const partes = cs.match(/[\d.]+/g)!.map(Number);
    const alfa = partes.length > 3 ? partes[3] : 1;
    const composto = partes.slice(0, 3).map((v, i) => v * alfa + fundoPagina[i] * (1 - alfa));
    const a = lum(rgb(getComputedStyle(rotulo).color));
    const b = lum(composto);
    const [alto, baixo] = a > b ? [a, b] : [b, a];
    return { razao: (alto + 0.05) / (baixo + 0.05) };
  });

  expect(r, "a barra sticky precisa existir na tela").not.toBeNull();
  expect(r!.razao, `contraste do rótulo na barra: ${r!.razao.toFixed(2)}:1`).toBeGreaterThan(4.5);
});

test("a ocorrência da empresa aparece no menu e abona o dia", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  const primeira = page.locator("table.ledger tbody tr").first();
  await primeira.hover();
  await primeira.locator(".oc-add").click();

  const menu = page.locator(".menu-oc");
  await expect(menu).toContainText("Desta empresa");
  await menu.getByRole("button", { name: "Descanso obrigatório" }).click();

  await expect(primeira.locator(".oc")).toHaveText("Descanso obrigatório");
  // efeito "abona": as horas previstas do dia vão a zero
  await expect(primeira.locator("td").nth(8)).toHaveText("0:00");
});

test("cadastrar ocorrência na empresa recusa nome da CLT e nome repetido", async ({ page }) => {
  await entrar(page);
  await page.getByRole("navigation").getByRole("button", { name: "Empresas", exact: true }).first().click();
  // O card da empresa é recolhível; o editor abre pelo botão "Editar empresa".
  await page.getByRole("button", { name: /aurora alimentos/i }).first().click();
  await page.getByRole("button", { name: /editar empresa/i }).first().click();

  await page.getByRole("button", { name: /ocorrências desta empresa/i }).click();
  const nome = page.getByPlaceholder("Ex.: Descanso obrigatório");

  // nome da CLT é recusado: OC_ZERA decide primeiro e o cadastro seria ignorado
  await nome.fill("FÉRIAS");
  await page.getByRole("button", { name: "Incluir" }).last().click();
  await expect(page.getByText(/já é uma ocorrência da CLT/i)).toBeVisible();

  // nome já cadastrado nesta empresa também
  await nome.fill("Descanso obrigatório");
  await page.getByRole("button", { name: "Incluir" }).last().click();
  await expect(page.getByText(/já tem uma ocorrência chamada/i)).toBeVisible();

  // nome novo entra
  await nome.fill("Sobreaviso");
  await page.getByRole("button", { name: "Incluir" }).last().click();
  await expect(page.getByText(/já tem uma ocorrência chamada/i)).toBeHidden();
  await expect(page.getByTitle("Abona o dia").filter({ hasText: "Sobreaviso" })).toBeVisible();
});

test("a rubrica do escritório vem do banco, não do navegador", async ({ page }) => {
  // "rb_acordo01" só existe na fixture do banco — o navegador do teste começa
  // limpo. Se ela aparece, a lista veio do Supabase. Era exatamente isso que
  // faltava: antes a lista morava no navegador e a mesma ficha apurava
  // diferente em cada máquina do escritório.
  await entrar(page);
  const cache = await page.evaluate(() => localStorage.getItem("cp_rubricas"));
  expect(cache, "o cache local deve ter sido preenchido pelo banco").toContain("rb_acordo01");

  await abrirGrade(page);
  const primeira = page.locator("table.ledger tbody tr").first();
  await primeira.hover();
  await primeira.locator(".oc-add").click();

  const menu = page.locator(".menu-oc");
  await expect(menu.getByRole("button", { name: "Acordo de compensação" })).toBeVisible();
  await menu.getByRole("button", { name: "Acordo de compensação" }).click();

  await expect(primeira.locator(".oc")).toHaveText("Acordo de compensação");
  // efeito "abona" da rubrica: as horas previstas do dia vão a zero
  await expect(primeira.locator("td").nth(8)).toHaveText("0:00");
});

test("Esc fecha o menu sem marcar nada", async ({ page }) => {
  await entrar(page);
  await abrirGrade(page);

  const primeira = page.locator("table.ledger tbody tr").first();
  await primeira.hover();
  await primeira.locator(".oc-add").click();
  await expect(page.locator(".menu-oc")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.locator(".menu-oc")).toBeHidden();
  await expect(primeira.locator(".oc")).toHaveCount(0);
});
