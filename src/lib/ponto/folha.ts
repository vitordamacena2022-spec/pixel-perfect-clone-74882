/*
 * Contas de folha a partir do salário: valor da hora, horas extras e DSR.
 *
 * São exatamente as fórmulas que o recibo já usava, movidas para cá sem
 * mudança, para poderem ser testadas e reaproveitadas por uma calculadora
 * avulsa — aquela em que se digita só o salário, sem empresa nem funcionário
 * cadastrado.
 *
 * Regra de cálculo neste projeto é decisão travada: nada aqui foi reinventado.
 * Se algum número parecer errado, é para relatar, não para corrigir por conta.
 */

/** Jornada mensal padrão da CLT para 44h semanais. */
export const JORNADA_MENSAL_PADRAO = 220;

/**
 * A fórmula do DSR ainda é a provisória do sistema.
 *
 * O recibo carrega esta mesma marca desde antes: `(base ÷ dias úteis) × dias de
 * descanso`. Enquanto for `false`, todo lugar que mostra DSR precisa dizer que
 * é provisório — apresentar como definitivo seria mentir sobre a confiança que
 * o próprio sistema tem no número.
 */
export const DSR_FORMULA_OFICIAL = false;

export type EntradaFolha = {
  salario: number;
  /** Divisor da hora. 220 para 44h semanais; 200 para 40h. */
  jornadaMes?: number;
  ex50Min?: number;
  ex100Min?: number;
  /** Dias úteis do mês, para ratear o DSR. */
  diasUteis?: number;
  /** Domingos + feriados do mês. */
  diasDescanso?: number;
};

export type ResultadoFolha = {
  valorMinuto: number;
  valorHora: number;
  valorMinuto50: number;
  valorMinuto100: number;
  valorExtras50: number;
  valorExtras100: number;
  totalExtras: number;
  dsrSobreExtras: number;
  total: number;
  dsrProvisorio: boolean;
};

const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

/**
 * DSR sobre uma base qualquer: `(base ÷ dias úteis) × dias de descanso`.
 *
 * Serve tanto para extras quanto para comissão — é a mesma conta, muda só o que
 * entra como base. Dias úteis zerado devolve zero em vez de dividir por zero.
 */
export function dsrSobre(base: number, diasUteis: number, diasDescanso: number): number {
  const b = num(base), du = num(diasUteis), dd = num(diasDescanso);
  if (du <= 0 || b <= 0) return 0;
  return (b / du) * dd;
}

/** Valor de um minuto de trabalho normal. */
export function valorMinutoDe(salario: number, jornadaMes = JORNADA_MENSAL_PADRAO): number {
  const s = num(salario), j = num(jornadaMes);
  return s > 0 && j > 0 ? s / j / 60 : 0;
}

/**
 * Calcula extras e DSR a partir do salário.
 *
 * Os adicionais são os da CLT: 50% na extra comum, 100% em domingo e feriado.
 * O minuto extra é o minuto normal multiplicado por 1,5 e por 2 — e não o
 * minuto normal mais um percentual à parte, que daria o mesmo número por outro
 * caminho e confundiria a conferência.
 */
export function calcularFolha(e: EntradaFolha): ResultadoFolha {
  const valorMinuto = valorMinutoDe(e.salario, e.jornadaMes ?? JORNADA_MENSAL_PADRAO);
  const valorMinuto50 = valorMinuto * 1.5;
  const valorMinuto100 = valorMinuto * 2;

  const valorExtras50 = num(e.ex50Min) * valorMinuto50;
  const valorExtras100 = num(e.ex100Min) * valorMinuto100;
  const totalExtras = valorExtras50 + valorExtras100;

  const dsrSobreExtras = dsrSobre(totalExtras, num(e.diasUteis), num(e.diasDescanso));

  return {
    valorMinuto,
    valorHora: valorMinuto * 60,
    valorMinuto50,
    valorMinuto100,
    valorExtras50,
    valorExtras100,
    totalExtras,
    dsrSobreExtras,
    total: totalExtras + dsrSobreExtras,
    dsrProvisorio: !DSR_FORMULA_OFICIAL,
  };
}
