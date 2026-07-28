// PDF vetorial do recibo (2 vias por página) — mesmo conteúdo de reciboSecaoHTML.
//
// Existe porque a janela de impressão do navegador não dá um documento estável:
// o Chrome carimba cabeçalho e rodapé próprios, a quebra de página muda conforme
// a impressora escolhida, e o resultado depende do que o usuário marcar na caixa
// de diálogo. Aqui a margem é fixa em A4 e o texto é vetorial.
import { jsPDF } from "jspdf";

export type ReciboDados = {
  empN: string;
  cidade: string;
  nome: string;
  valorFmt: string; // já formatado em BRL
  composicao: string;
  ref: string;
  hoje: string;
  cnpj?: string;
};

const MARGEM = 20;
const LARG = 210 - MARGEM * 2;

function desenharVia(doc: jsPDF, r: ReciboDados, y: number, etiqueta: string): number {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(110);
  doc.text(etiqueta, 210 - MARGEM, y, { align: "right", charSpace: 0.8 });
  y += 7;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(17);
  doc.text("RECIBO DE PAGAMENTO", 105, y, { align: "center", charSpace: 1.2 });
  y += 3.5;
  doc.setDrawColor(17);
  doc.setLineWidth(0.5);
  doc.line(MARGEM, y, 210 - MARGEM, y);
  y += 10;

  doc.setFontSize(12);
  doc.text(`Valor: ${r.valorFmt}`, MARGEM, y);
  y += 9;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  const corpo = `Eu, ${r.nome}, declaro ter recebido de ${r.empN}${r.cnpj ? ` (${r.cnpj})` : ""} a importância de ${r.valorFmt}${r.composicao}, referente a ${r.ref}, dando plena, geral e irrevogável quitação pelo valor discriminado.`;
  const linhas = doc.splitTextToSize(corpo, LARG);
  doc.text(linhas, MARGEM, y, { lineHeightFactor: 1.8, maxWidth: LARG });
  y += linhas.length * 11 * 0.3528 * 1.8 + 8;

  doc.text(`${r.cidade ? r.cidade + ", " : ""}${r.hoje}.`, MARGEM, y);
  y += 22;

  doc.setLineWidth(0.3);
  doc.line(MARGEM, y, MARGEM + 80, y);
  y += 5;
  doc.text(r.nome, MARGEM + 40, y, { align: "center" });
  y += 4.5;
  doc.setFontSize(8);
  doc.setTextColor(90);
  doc.text("Empregado(a)", MARGEM + 40, y, { align: "center" });
  doc.setTextColor(17);
  return y + 6;
}

/** Gera um PDF A4 com um recibo por página, cada um em 2 vias com linha de recorte. */
export function gerarReciboPDF(recibos: ReciboDados[]): Blob {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  recibos.forEach((r, i) => {
    if (i > 0) doc.addPage();
    const fimVia1 = desenharVia(doc, r, 18, "1ª VIA — EMPREGADOR");
    doc.setDrawColor(150);
    doc.setLineWidth(0.2);
    doc.setLineDashPattern([2, 2], 0);
    doc.line(MARGEM, fimVia1 + 4, 210 - MARGEM, fimVia1 + 4);
    doc.setLineDashPattern([], 0);
    doc.setFontSize(7);
    doc.setTextColor(150);
    doc.text("recorte aqui", 105, fimVia1 + 3, { align: "center" });
    doc.setTextColor(17);
    desenharVia(doc, r, fimVia1 + 14, "2ª VIA — EMPREGADO");
  });
  return doc.output("blob");
}

/** Baixa o PDF com o nome informado. Devolve false se o navegador bloquear. */
export function baixarReciboPDF(recibos: ReciboDados[], nomeArquivo: string): boolean {
  try {
    const url = URL.createObjectURL(gerarReciboPDF(recibos));
    const a = document.createElement("a");
    a.href = url;
    a.download = nomeArquivo.replace(/[^\w\s.-]/g, "").replace(/\s+/g, "_");
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch {
    return false;
  }
}
