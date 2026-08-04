import type { Dia, Empresa, Jornada, OcorrenciaEmpresa } from "./types";

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
export const SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
export const OCORRENCIAS = ["", "FALTA (injustificada)", "ATESTADO", "FÉRIAS", "FOLGA", "AFASTADO", "NÃO ADMITIDO", "DESLIGADO"];
export const OC_ZERA = new Set(["ATESTADO", "FÉRIAS", "FOLGA", "AFASTADO", "NÃO ADMITIDO", "DESLIGADO"]);

/**
 * Agrupamento das ocorrências para o menu da grade. Os grupos não são escolha de
 * layout: saem do efeito real na apuração — quem está em OC_ZERA abona o dia (as
 * horas previstas vão a zero), quem não está mantém o dia devido e ele vira falta.
 *
 * "Fora do contrato" abona igual, mas fica à parte porque a leitura é outra: não
 * é que o dia foi abonado, é que não havia contrato naquele dia.
 */
export const GRUPOS_OCORRENCIA: { titulo: string; dica: string; itens: string[] }[] = [
  { titulo: "Abona o dia", dica: "não conta como hora devida", itens: ["ATESTADO", "FÉRIAS", "FOLGA", "AFASTADO"] },
  { titulo: "Desconta o dia", dica: "o dia continua devido", itens: ["FALTA (injustificada)"] },
  { titulo: "Fora do contrato", dica: "também abona", itens: ["NÃO ADMITIDO", "DESLIGADO"] },
];

/**
 * Registro global de rubricas (justificativas de falta) configurado em
 * Configurações → Folha. Quando uma rubrica está registrada, ela decide o
 * rótulo e o efeito; sem registro, valem os padrões da CLT abaixo.
 */
export type RubricaGlobal = { id: string; nome: string; efeito: "abona" | "desconta" };
let RUBRICAS_GLOBAIS: RubricaGlobal[] = [];
export function setRubricasGlobais(lista: RubricaGlobal[] | null | undefined) { RUBRICAS_GLOBAIS = lista || []; }
export function getRubricasGlobais(): RubricaGlobal[] { return RUBRICAS_GLOBAIS; }
const acharRubrica = (oc: string) => RUBRICAS_GLOBAIS.find((r) => r.id === oc || r.nome === oc);

/** "FALTA (injustificada)" → "Falta injustificada", para caber na linha da grade. */
export function rotuloOcorrencia(oc: string): string {
  if (!oc) return "";
  const base = acharRubrica(oc)?.nome || oc;
  const limpo = base.replace(/\s*\((.*)\)\s*/, " $1").trim();
  return limpo.charAt(0) + limpo.slice(1).toLowerCase();
}

/**
 * A ocorrência abona o dia (zera as horas previstas)?
 *
 * Primeiro vale o registro global (o que o usuário configurou em Folha). Sem
 * registro, as da CLT decidem e não podem ser sobrescritas por cadastro da
 * empresa.
 *
 * Ocorrência desconhecida (nome que não é da CLT nem está no cadastro da
 * empresa — típico de ficha antiga cuja ocorrência foi removida depois) não
 * abona: o dia continua devido, que é o comportamento conservador.
 */
export function ocorrenciaAbona(oc: string, ocorrenciasEmpresa?: OcorrenciaEmpresa[] | null): boolean {
  if (!oc) return false;
  const g = acharRubrica(oc);
  if (g) return g.efeito === "abona";
  if (OC_ZERA.has(oc)) return true;
  if (OCORRENCIAS.includes(oc)) return false; // CLT que não abona, como FALTA
  return (ocorrenciasEmpresa || []).find((o) => o.nome === oc)?.efeito === "abona";

}

export function parseTime(v: string | null | undefined): number | null {
  if (!v) return null;
  const s = String(v).trim().replace(".", ":").replace("h", ":");
  let m: RegExpMatchArray | [null, string, string] | null = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) { const d = s.match(/^(\d{3,4})$/); if (d) m = [null, d[1].slice(0, -2), d[1].slice(-2)]; }
  if (!m) return null;
  const h = +m[1]!, mi = +m[2]!;
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}
export const normTime = (v: string): string => {
  const t = parseTime(v);
  return t === null ? "" : `${pad2(Math.floor(t / 60))}:${pad2(t % 60)}`;
};

/**
 * Filtra o que se digita numa célula de hora: só dígitos, no máximo quatro.
 *
 * Antes a célula aceitava texto livre — dava para escrever "080000" ou "as 8h",
 * e só no `blur` se descobria que não virava hora nenhuma. Quatro dígitos é o
 * teto natural de HH:MM e não há nada além disso para digitar.
 *
 * O dois-pontos só entra no quarto dígito. De 1 a 3 dígitos o texto fica cru
 * porque `parseTime` já entende "800" como 8:00 — quem digita três dígitos e
 * sai da célula continua sendo atendido. Formatar antes disso mostraria "0:80"
 * no meio da digitação de "0800", que é pior do que não formatar.
 */
export function digitarHora(v: string): string {
  const d = String(v ?? "").replace(/\D/g, "").slice(0, 4);
  return d.length === 4 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
}

/**
 * Lê uma DURAÇÃO escrita em horas e devolve minutos.
 *
 * Não é hora do relógio, e por isso não passa por `parseTime`: 30 horas de
 * extra num mês é rotina, e `parseTime` recusaria qualquer coisa acima de
 * 23:59. Aqui não há teto.
 *
 * Aceita as três formas que aparecem num aviso de escritório:
 *   "12:30" → 750 · "12" → 720 · "12,5" ou "12.5" → 750
 *
 * Devolve `null` quando não dá para ler — quem chama decide se ignora ou avisa.
 * String vazia é 0, porque apagar o campo é zerar, não errar.
 */
export function minutosDeDuracao(v: string | null | undefined): number | null {
  const s = String(v ?? "").trim().toLowerCase().replace(",", ".").replace("h", ":").replace(/:$/, "");
  if (!s) return 0;
  const hm = s.match(/^(\d+):([0-5]?\d)$/);
  if (hm) return +hm[1]! * 60 + +hm[2]!;
  const dec = s.match(/^(\d+(?:\.\d+)?)$/);
  if (dec) return Math.round(+dec[1]! * 60);
  return null;
}

/**
 * Filtra o que se digita num campo de duração: dígitos, separador de hora
 * (`:` ou `h`) e vírgula decimal.
 *
 * O `h` fica de propósito. Sem ele, quem escrevesse "12h30" via o `h` sumir e
 * sobrar "1230" — que a leitura entende como 1230 HORAS. Deixando passar, a
 * conversão trata como 12:30, que é o que a pessoa quis dizer.
 */
export const digitarDuracao = (v: string): string =>
  String(v ?? "").replace(/[^\dhH:,.]/g, "").slice(0, 7);
export const fmtHM = (min: number, signed?: boolean): string => {
  const a = Math.abs(min);
  const s = `${Math.floor(a / 60)}:${pad2(Math.round(a % 60))}`;
  if (!signed) return s;
  return min > 0 ? `+${s}` : min < 0 ? `-${s}` : "0:00";
};

export function easter(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
    f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31),
    da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
}

export function holidaysFor(mes: number, ano: number, emp?: Partial<Empresa> | null): Record<number, string> {
  const map: Record<number, string> = {};
  const add = (d: number, m: number, nome: string) => { if (m === mes) map[d] = nome; };
  add(1, 1, "Confraternização Universal"); add(21, 4, "Tiradentes"); add(1, 5, "Dia do Trabalho");
  add(7, 9, "Independência"); add(12, 10, "N. Sra. Aparecida"); add(2, 11, "Finados");
  add(15, 11, "Proclamação da República"); add(25, 12, "Natal");
  if (ano >= 2024) add(20, 11, "Consciência Negra (nacional)");
  const p = easter(ano);
  const off = (n: number) => new Date(p.getFullYear(), p.getMonth(), p.getDate() + n);
  const ss = off(-2); add(ss.getDate(), ss.getMonth() + 1, "Sexta-feira Santa");
  if (emp?.corpus !== false) { const cc = off(60); add(cc.getDate(), cc.getMonth() + 1, "Corpus Christi"); }
  if (emp?.carnaval) { const c1 = off(-48), c2 = off(-47); add(c1.getDate(), c1.getMonth() + 1, "Carnaval"); add(c2.getDate(), c2.getMonth() + 1, "Carnaval"); }
  (emp?.feriadosExtras || []).forEach((f) => add(+f.dia, +f.mes, f.nome || "Feriado local"));
  return map;
}

export const diasNoMes = (m: number, a: number) => new Date(a, m, 0).getDate();

// Minutos da interseção do intervalo [e, s] (em minutos desde 00:00 do dia da entrada,
// s pode ser > 1440 quando vira a meia-noite) com a faixa noturna 22h–05h.
// Considera as faixas do dia anterior, do dia e do dia seguinte, cobrindo todas as viradas usuais.
export function noturnoMin(e: number, s: number): number {
  const janelas: [number, number][] = [[-120, 300], [1320, 1740], [2760, 3180]];
  let acc = 0;
  for (const [a, b] of janelas) {
    const lo = Math.max(e, a), hi = Math.min(s, b);
    if (hi > lo) acc += hi - lo;
  }
  return acc;
}

/**
 * `ocorrenciasEmpresa` é opcional de propósito: omitir mantém exatamente o
 * comportamento anterior, quando só existiam as ocorrências da CLT.
 */
export function calcDia(
  dia: Dia, wd: number, feriado: boolean, jor: Jornada, tolMin: number,
  ocorrenciasEmpresa?: OcorrenciaEmpresa[] | null,
) {
  let worked = 0, incompleto = false;
  (["m", "t", "e"] as const).forEach((k) => {
    const p = dia?.[k] || ["", ""];
    const e = parseTime(p[0]), s = parseTime(p[1]);
    if (e !== null && s !== null && s > e) worked += s - e;
    else if ((e !== null) !== (s !== null)) incompleto = true;
  });
  let prev = 0;
  const oc = dia?.oc || "";
  if (feriado || ocorrenciaAbona(oc, ocorrenciasEmpresa)) prev = 0;
  else if (wd === 0) prev = 0;
  else if (wd === 6) prev = Math.round((jor.sab || 0) * 60);
  else if (wd === 5) prev = Math.round((jor.sex ?? jor.sem) * 60);
  else prev = Math.round((jor.sem || 0) * 60);
  let saldo = worked - prev;
  if (Math.abs(saldo) <= (tolMin || 0)) saldo = 0;
  return { worked, prev, saldo, incompleto };
}
