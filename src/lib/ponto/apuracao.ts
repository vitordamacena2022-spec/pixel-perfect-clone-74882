import * as XLSX from "xlsx";
import {
  MESES,
  calcDia as calcDiaBase,
  diasNoMes,
  fmtHM,
  holidaysFor,
  noturnoMin,
  parseTime,
} from "./calculo";
import type { Empresa, Ficha } from "./types";

/* Totais com separação de extras / noturnas / faltas — sem compensação entre si. */
export function totaisFicha(f: Ficha, emp?: Partial<Empresa> | null) {
  if (f.totais && typeof (f.totais as any).nt === "number") return f.totais;
  const fer = holidaysFor(f.mes, f.ano, emp || undefined);
  const n = diasNoMes(f.mes, f.ano);
  let tw = 0, tp = 0, ex = 0, fa = 0, nt = 0;
  for (let d = 1; d <= n; d++) {
    const wd = new Date(f.ano, f.mes - 1, d).getDay();
    const dia = f.dias?.[d] || {};
    const c = calcDiaBase(dia, wd, !!fer[d], f.jornada, f.jornada.tol);
    // noturno não é retornado por calcDiaBase — recomputa aqui.
    let noturno = 0;
    (["m", "t", "e"] as const).forEach((k) => {
      const p = (dia as any)?.[k] || ["", ""];
      const e = parseTime(p[0]); const s0 = parseTime(p[1]);
      if (e !== null && s0 !== null) {
        let s = s0, dur = s - e;
        if (dur < 0) { s = s0 + 1440; dur = s - e; }
        if (dur > 0 && dur <= 16 * 60) noturno += noturnoMin(e, s);
      }
    });
    tw += c.worked; tp += c.prev; nt += noturno;
    if (c.saldo > 0) ex += c.saldo;
    if (c.saldo < 0) fa += -c.saldo;
  }
  return { tw, tp, liq: tw - tp, ex, fa, nt };
}

/* Constrói a aba XLSX do cartão individual, com o bloco
   "EXTRAS, NOTURNAS E FALTAS" e a célula de noturnas no formato [h]:mm. */
export function montarAbaPontoWS(f: Ficha, emp?: Partial<Empresa> | null) {
  const empD = emp || ({} as any);
  const fer = holidaysFor(f.mes, f.ano, empD);
  const nDias = diasNoMes(f.mes, f.ano);
  const jor: any = f.jornada || {};
  const ws: any = {};
  const merges: any[] = [];
  const put = (r: number, c: number, cell: any) => { ws[XLSX.utils.encode_cell({ r: r - 1, c: c - 1 })] = cell; };
  const txt = (v: any) => ({ t: "s", v });
  const num = (v: any, z?: any) => ({ t: "n", v, z });
  const fx = (formula: string, z?: any, t?: any) => ({ t: t || "n", v: t === "s" ? "" : 0, f: formula, z });
  const tempo = (str: any) => { const m = parseTime(str); return m == null ? null : m / 1440; };

  merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 10 } });
  put(1, 1, txt(`CARTÃO DE PONTO — ${(f.funcionario || "").toUpperCase()} — ${MESES[f.mes - 1].toUpperCase()}/${f.ano}`));
  put(2, 1, txt("Funcionário:")); put(2, 2, txt(f.funcionario || ""));
  put(3, 1, txt("Empresa:")); put(3, 2, txt(`${empD.nome || ""}${empD.cidade ? " — " + empD.cidade + "/" + (empD.uf || "") : ""}`));
  put(2, 13, txt("Jornada Seg–Qui (h):")); put(2, 14, num(+jor.sem || 0));
  put(3, 13, txt("Jornada Sábado (h):")); put(3, 14, num(+jor.sab || 0));
  put(4, 13, txt("Tolerância diária (min):")); put(4, 14, num(+jor.tol || 0));
  put(5, 13, txt("Jornada Sexta (h):")); put(5, 14, num(+(jor.sex ?? jor.sem) || 0));

  const HEADS = ["Data", "Dia da Semana", "Entrada Manhã", "Saída Manhã", "Entrada Tarde", "Saída Tarde", "Entrada Extra", "Saída Extra", "Horas Trabalhadas", "Jornada Prevista", "Saldo do Dia (c/ tolerância)"];
  HEADS.forEach((h, i) => put(4, i + 1, txt(h)));
  const start = 5;
  for (let d = 1; d <= nDias; d++) {
    const r = start + d - 1;
    const dia: any = f.dias?.[d];
    put(r, 1, { t: "d", v: new Date(f.ano, f.mes - 1, d), z: "dd/mm/yyyy" });
    const px: any = { m: [3, 4], t: [5, 6], e: [7, 8] };
    Object.keys(px).forEach((k) => {
      const vi = tempo(dia?.[k]?.[0]); const vo = tempo(dia?.[k]?.[1]);
      if (vi != null) put(r, px[k][0], num(vi, "hh:mm"));
      if (vo != null) put(r, px[k][1], num(vo, "hh:mm"));
    });
    const prevFx = `IF(WEEKDAY(A${r})=1,0,IF(WEEKDAY(A${r})=7,$N$3/24,IF(WEEKDAY(A${r})=6,$N$5/24,$N$2/24)))`;
    put(r, 10, fer[d] ? num(0, "[h]:mm") : fx(prevFx, "[h]:mm"));
  }
  const last = start + nDias - 1;
  const sr = last + 2;
  put(sr, 1, txt("RESUMO DO MÊS"));
  put(sr + 1, 1, txt("Total Horas Trabalhadas:")); put(sr + 1, 2, fx(`SUM(I${start}:I${last})`, "[h]:mm"));
  put(sr + 2, 1, txt("Total Horas Previstas:")); put(sr + 2, 2, fx(`SUM(J${start}:J${last})`, "[h]:mm"));
  put(sr + 3, 1, txt("Saldo Final (horas):")); put(sr + 3, 2, fx(`SUM(L${start}:L${last})`, "0.00"));

  const dr = sr + 7;
  const ntMin = (totaisFicha(f, empD) as any).nt || 0;
  put(dr, 1, txt("EXTRAS, NOTURNAS E FALTAS (sem compensar entre si)"));
  put(dr + 1, 1, txt("Total Horas Extras:")); put(dr + 1, 2, fx(`SUMIF(L${start}:L${last},">0")/24`, "[h]:mm"));
  put(dr + 2, 1, txt("Total Horas Noturnas (22h–5h):")); put(dr + 2, 2, num(ntMin / 1440, "[h]:mm"));
  put(dr + 3, 1, txt("Total Horas Faltantes:")); put(dr + 3, 2, fx(`ABS(SUMIF(L${start}:L${last},"<0"))/24`, "[h]:mm"));
  ws["!ref"] = `A1:N${dr + 3}`;
  ws["!merges"] = merges;
  return { ws, ntRow: dr + 2, ntCol: 2 };
}

/* AoA do extrato de banco de horas (uma linha por competência, com coluna Noturnas). */
export type ExtratoLinha = {
  fx: Ficha;
  t: { tw: number; tp: number; ex: number; fa: number; liq: number; nt?: number };
  fech: boolean;
  ac: number | null;
};
export function buildExtratoAoA(empNome: string, funcNome: string, comAcum: ExtratoLinha[]) {
  const rows: any[][] = [
    ["EXTRATO DE BANCO DE HORAS"],
    [`Empresa: ${empNome}  ·  Funcionário: ${funcNome}`],
    ["Rascunhos aparecem na lista mas não entram no acumulado"],
    [],
    ["Competência", "Status", "Setor", "Trabalhado", "Previsto", "Extras", "Noturnas", "Faltas", "Saldo do mês", "Acumulado"],
  ];
  comAcum.forEach(({ fx, t, fech, ac }) => rows.push([
    `${MESES[fx.mes - 1]}/${fx.ano}`, fech ? "Fechada" : "Rascunho",
    fx.setor || "—",
    fmtHM(t.tw), fmtHM(t.tp), fmtHM(t.ex), fmtHM(t.nt || 0), fmtHM(t.fa), fmtHM(t.liq, true),
    fech && ac != null ? fmtHM(ac, true) : "—",
  ]));
  return rows;
}
export const EXTRATO_HEADER_ROW = 4; // índice 0-based da linha de cabeçalho
export const EXTRATO_SETOR_COL = 2;
export const EXTRATO_NT_COL = 6;     // índice 0-based da coluna Noturnas

/* AoA do resumo mensal por empresa. Coluna Noturnas na posição 4 (0-based). */
export function buildResumoMesAoA(
  emp: Partial<Empresa> | null | undefined,
  lista: Array<{ f: Ficha; t: { tw: number; tp: number; ex: number; fa: number; liq: number; nt?: number } }>,
  mes: number,
  ano: number,
) {
  const rows: any[][] = [
    ["RESUMO MENSAL DE PONTO"],
    [`Empresa: ${emp?.nome || "—"}  ·  ${emp?.cidade || ""}/${emp?.uf || ""}`],
    [`Competência: ${MESES[mes - 1]}/${ano}`],
    ["Tolerância diária conforme Súmula 366 TST · extras e faltas sem compensar entre si"],
    [],
    ["Funcionário", "Setor", "Trabalhado", "Previsto", "Extras", "Noturnas", "Faltas", "Saldo", "Situação", "Status da ficha"],
  ];
  let tw = 0, tp = 0, tex = 0, tnt = 0, tfa = 0;
  lista.forEach(({ f, t }) => {
    tw += t.tw; tp += t.tp; tex += t.ex; tnt += (t.nt || 0); tfa += t.fa;
    rows.push([
      f.funcionario || "—",
      f.setor || "—",
      fmtHM(t.tw), fmtHM(t.tp), fmtHM(t.ex), fmtHM(t.nt || 0), fmtHM(t.fa), fmtHM(t.liq, true),
      t.liq > 0 ? "Horas extras" : t.liq < 0 ? "Horas faltantes" : "Em dia",
      f.status === "fechada" ? "Fechada" : "Rascunho",
    ]);
  });
  rows.push([]);
  rows.push(["TOTAL", "", fmtHM(tw), fmtHM(tp), fmtHM(tex), fmtHM(tnt), fmtHM(tfa), fmtHM(tw - tp, true), "", `${lista.length} ficha(s)`]);
  return rows;
}
export const RESUMO_HEADER_ROW = 5;
export const RESUMO_SETOR_COL = 1;
export const RESUMO_NT_COL = 5;
