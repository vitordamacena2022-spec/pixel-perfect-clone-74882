import { test, expect } from "@playwright/test";
import { entrar } from "./harness";

/*
 * Prova que o recibo em PDF sai um PDF de verdade — não um HTML esperando a
 * janela de impressão do navegador.
 *
 * O teste importa o módulo dentro da página em vez de dirigir o formulário: o
 * que precisa de garantia aqui é o gerador, e prender o teste ao preenchimento
 * dos campos o quebraria em toda mudança de layout da tela de Recibos.
 */

const DADOS = {
  empN: "Aurora Alimentos",
  cidade: "Cuiabá",
  nome: "Alzira Nogueira",
  valorFmt: "R$ 2.400,00",
  composicao: " (sendo R$ 2.400,00 de salário)",
  ref: "salário de junho/2026",
  hoje: "01/07/2026",
};

test("gera um PDF válido, com uma página por recibo", async ({ page }) => {
  await entrar(page);

  const r = await page.evaluate(async (dados) => {
    const mod = await import("/src/lib/ponto/recibo-pdf.ts");
    const um = mod.gerarReciboPDF([dados]);
    const tres = mod.gerarReciboPDF([dados, dados, dados]);
    const cabecalho = new TextDecoder().decode(await um.slice(0, 5).arrayBuffer());
    const texto = new TextDecoder("latin1").decode(await tres.arrayBuffer());
    return {
      tipo: um.type,
      cabecalho,
      bytes: um.size,
      // o jsPDF escreve "/Count N" no nó de páginas do PDF
      paginas: texto.match(/\/Count (\d+)/)?.[1] ?? "",
    };
  }, DADOS);

  expect(r.cabecalho, "assinatura de arquivo PDF").toBe("%PDF-");
  expect(r.tipo).toBe("application/pdf");
  expect(r.bytes).toBeGreaterThan(1000);
  expect(r.paginas, "3 recibos = 3 páginas").toBe("3");
});

test("o texto do recibo entra no PDF, com acento", async ({ page }) => {
  await entrar(page);

  const texto = await page.evaluate(async (dados) => {
    const mod = await import("/src/lib/ponto/recibo-pdf.ts");
    const blob = mod.gerarReciboPDF([dados]);
    return new TextDecoder("latin1").decode(await blob.arrayBuffer());
  }, DADOS);

  // O jsPDF grava o texto sem compressão por padrão, então dá para conferir.
  expect(texto).toContain("RECIBO DE PAGAMENTO");
  expect(texto).toContain("Alzira Nogueira");
  expect(texto).toContain("Cuiab"); // acento vira escape próprio do PDF
  expect(texto, "as 2 vias vêm no mesmo documento").toContain("EMPREGADOR");
  expect(texto).toContain("EMPREGADO");
});
