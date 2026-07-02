import * as XLSX from "xlsx";
import { MESES, SEM, calcDia, diasNoMes, fmtHM, holidaysFor, pad2 } from "./calculo";
import type { Empresa, Ficha } from "./types";

export function exportXLSX(f: Ficha, emp: Empresa | null) {
  const empD = emp || ({} as Partial<Empresa>);
  const fer = holidaysFor(f.mes, f.ano, empD);
  const nDias = diasNoMes(f.mes, f.ano);
  const rows: any[][] = [
    ["CONTROLE DE PONTO"],
    [`Empresa: ${empD.nome || "—"}  ·  ${empD.cidade || ""}/${empD.uf || ""}`],
    [`Funcionário: ${f.funcionario}`],
    [`Competência: ${MESES[f.mes - 1]}/${f.ano}`],
    [`Jornada: seg–qui ${f.jornada.sem}h · sex ${f.jornada.sex}h · sáb ${f.jornada.sab}h · tolerância ${f.jornada.tol} min (Súmula 366 TST)`],
    [],
    ["Dia", "Sem", "Ocorrência", "Ent. Manhã", "Saí. Manhã", "Ent. Tarde", "Saí. Tarde", "Ent. Extra", "Saí. Extra", "Trabalhado", "Previsto", "Saldo"],
  ];
  let tw = 0, tp = 0, ex = 0, fa = 0;
  for (let d = 1; d <= nDias; d++) {
    const wd = new Date(f.ano, f.mes - 1, d).getDay();
    const dia = f.dias[d] || {};
    const c = calcDia(dia, wd, !!fer[d], f.jornada, f.jornada.tol);
    tw += c.worked; tp += c.prev;
    if (c.saldo > 0) ex += c.saldo;
    if (c.saldo < 0) fa += -c.saldo;
    rows.push([
      d, SEM[wd],
      fer[d] ? `FERIADO (${fer[d]})` : (dia.oc || ""),
      dia.m?.[0] || "", dia.m?.[1] || "", dia.t?.[0] || "", dia.t?.[1] || "",
      dia.e?.[0] || "", dia.e?.[1] || "",
      fmtHM(c.worked), fmtHM(c.prev), fmtHM(c.saldo, true),
    ]);
  }
  const liq = tw - tp;
  rows.push([], ["RESUMO DO MÊS"], ["Total trabalhado", fmtHM(tw)], ["Total previsto", fmtHM(tp)],
    ["Saldo final", fmtHM(liq, true)],
    ["Situação", liq > 0 ? "Horas extras" : liq < 0 ? "Horas faltantes" : "Em dia"],
    [], ["EXTRAS E FALTAS (sem compensar entre si)"],
    ["Total de horas extras", fmtHM(ex)], ["Total de horas faltantes", fmtHM(fa)]);
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [{ wch: 4 }, { wch: 4 }, { wch: 24 }, ...Array(6).fill({ wch: 10 }), { wch: 11 }, { wch: 10 }, { wch: 9 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, (f.funcionario || "Ponto").slice(0, 30));
  XLSX.writeFile(wb, `ponto_${(empD.nome || "empresa").replace(/\s+/g, "_")}_${(f.funcionario || "func").replace(/\s+/g, "_")}_${pad2(f.mes)}_${f.ano}.xlsx`);
}

export async function redimensionar(file: File): Promise<{ dataUrl: string; b64: string; name: string }> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const MAX = 1600, sc = Math.min(1, MAX / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL("image/jpeg", 0.85);
        res({ dataUrl, b64: dataUrl.split(",")[1], name: file.name });
      };
      img.onerror = () => rej(new Error(`Não consegui abrir "${file.name}". Use JPG ou PNG.`));
      img.src = r.result as string;
    };
    r.onerror = () => rej(new Error("Falha ao ler o arquivo."));
    r.readAsDataURL(file);
  });
}
