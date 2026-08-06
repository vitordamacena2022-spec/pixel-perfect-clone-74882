import { ocorrenciaAbona } from "./calculo";
import type { OcorrenciaEmpresa } from "./types";

/*
 * A apuração que RODA. Não confundir com a de `calculo.ts`.
 *
 * Este arquivo é um recorte-e-colagem de `PontoApp.tsx`, sem uma vírgula
 * mudada. Estava lá dentro, num componente de 3500 linhas, sem ser exportado —
 * ou seja, sem ser testável. Toda a grade, o fechamento do mês e o recibo
 * passam por aqui.
 *
 * `calculo.ts` tem uma segunda `calcDia`, com os mesmos parâmetros e resultado
 * diferente, usada só por `apuracao.ts` e `xlsx.ts` — que por sua vez não são
 * usados por ninguém. Ela parece a canônica (mora em lib/, tem JSDoc, tem
 * teste) e é a mais pobre das duas: não vira a meia-noite, não conhece modo
 * diárias, não descarta par suspeito e não calcula noturno.
 *
 * `divergencia.test.ts` documenta essas diferenças com número. Enquanto as duas
 * existirem, quem for unificar precisa vir NESTA direção — migrar a tela para a
 * de `calculo.ts` zera todo turno noturno do escritório de uma vez.
 */

export const pad2 = (n: any) => String(n).padStart(2, "0");

/**
 * Lê uma hora do relógio.
 *
 * Mais permissiva que a `parseTime` de `calculo.ts`: aceita "8" e "8:" como
 * 8:00. É esta a que os operadores usam há meses — a célula normaliza no blur,
 * e por isso a diferença nunca apareceu em dado gravado.
 */
export function parseTime(v: any): number | null {
  if (!v) return null;
  const s = String(v).trim().replace(".", ":").replace("h", ":");
  const t = s.replace(/:$/, "");
  let m: any = t.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) { const d = t.match(/^(\d{3,4})$/); if (d) m = [null, d[1].slice(0, -2), d[1].slice(-2)]; }
  if (!m) { const u = t.match(/^(\d{1,2})$/); if (u) m = [null, u[1], "00"]; }
  if (!m) return null;
  const h = +m[1], mi = +m[2];
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

export const normTime = (v: any) => { const t = parseTime(v); return t === null ? "" : `${pad2(Math.floor(t / 60))}:${pad2(t % 60)}`; };

export const fmtHM = (min: number, signed?: boolean) => {
  const a = Math.abs(min), s = `${Math.floor(a / 60)}:${pad2(Math.round(a % 60))}`;
  if (!signed) return s;
  return min > 0 ? `+${s}` : min < 0 ? `-${s}` : "0:00";
};

// Minutos da interseção do intervalo [e, s] (em minutos desde 00:00 do dia da entrada,
// s pode ser > 1440 quando vira a meia-noite) com a faixa noturna 22h–05h.
// Considera as faixas do dia anterior, do dia e do dia seguinte, cobrindo todas as viradas usuais.
export function noturnoMin(e: number, s: number) {
  const janelas: [number, number][] = [[-120, 300], [1320, 1740], [2760, 3180]];
  let acc = 0;
  for (const [a, b] of janelas) {
    const lo = Math.max(e, a), hi = Math.min(s, b);
    if (hi > lo) acc += hi - lo;
  }
  return acc;
}

export function calcDia(dia: any, wd: number, feriado: boolean, jor: any, tolMin: number, diariasMode?: boolean, ocorrenciasEmpresa?: OcorrenciaEmpresa[] | null) {
  let worked = 0, noturno = 0, incompleto = false, virada = false, suspeito = false;
  ["m", "t", "e"].forEach((k) => {
    const p = dia?.[k] || ["", ""];
    const e = parseTime(p[0]), s0 = parseTime(p[1]);
    if (e !== null && s0 !== null) {
      let s = s0, dur = s - e;
      if (dur < 0) { s = s0 + 1440; dur = s - e; virada = true; }
      if (dur === 0 || dur > 16 * 60) suspeito = true;
      else { worked += dur; noturno += noturnoMin(e, s); }
    } else if ((e !== null) !== (s0 !== null)) incompleto = true;
  });
  let prev = 0;
  const oc = dia?.oc || "";
  if (feriado || ocorrenciaAbona(oc, ocorrenciasEmpresa)) prev = 0;
  else if (wd === 0) prev = 0;
  else if (wd === 6) prev = Math.round((jor.sab || 0) * 60);
  else if (wd === 5) prev = Math.round((jor.sex ?? jor.sem) * 60);
  else prev = Math.round((jor.sem || 0) * 60);
  // Modo diárias: dias sem nenhuma marcação e sem ocorrência não geram falta.
  if (diariasMode && worked === 0 && !oc && !feriado) prev = 0;
  let saldo = worked - prev;
  if (Math.abs(saldo) <= (tolMin || 0)) saldo = 0;
  return { worked, prev, saldo, incompleto, virada, suspeito, noturno };
}
