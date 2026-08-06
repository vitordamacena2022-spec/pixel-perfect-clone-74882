import { describe, it, expect } from "vitest";
import { calcularFolha, dsrSobre, valorMinutoDe, JORNADA_MENSAL_PADRAO } from "./folha";

/*
 * Estas contas saíram de dentro do recibo sem mudança. Os números abaixo são o
 * contrato: se algum deles mudar, o recibo que o escritório já imprimiu passa a
 * sair diferente.
 */

describe("valor do minuto e da hora", () => {
  it("segue o divisor de 220 horas", () => {
    // 2200 / 220 = 10 por hora.
    expect(valorMinutoDe(2200)).toBeCloseTo(10 / 60, 10);
    expect(JORNADA_MENSAL_PADRAO).toBe(220);
  });

  it("aceita outra jornada mensal — 40h semanais dão 200", () => {
    expect(valorMinutoDe(2000, 200)).toBeCloseTo(10 / 60, 10);
  });

  it("salário ou jornada zerada não divide por zero", () => {
    expect(valorMinutoDe(0)).toBe(0);
    expect(valorMinutoDe(2200, 0)).toBe(0);
    expect(valorMinutoDe(NaN)).toBe(0);
  });
});

describe("dsrSobre", () => {
  it("é base dividida por dias úteis, vezes os dias de descanso", () => {
    expect(dsrSobre(1000, 25, 5)).toBeCloseTo(200, 10);
    expect(dsrSobre(600, 22, 4)).toBeCloseTo((600 / 22) * 4, 10);
  });

  it("sem dias úteis devolve zero em vez de infinito", () => {
    expect(dsrSobre(1000, 0, 5)).toBe(0);
  });

  it("base zerada não gera DSR", () => {
    expect(dsrSobre(0, 25, 5)).toBe(0);
  });
});

describe("calcularFolha", () => {
  /*
   * Caso de conferência à mão, para alguém poder refazer no papel:
   *   salário 2200, jornada 220 → hora = 10,00 · minuto = 0,16666...
   *   10h a 50%  = 600 min × (0,16666 × 1,5) = 150,00
   *   2h  a 100% = 120 min × (0,16666 × 2,0) =  40,00
   *   extras = 190,00
   *   DSR = (190 ÷ 22) × 4 = 34,5454...
   */
  const r = calcularFolha({
    salario: 2200, jornadaMes: 220,
    ex50Min: 600, ex100Min: 120,
    diasUteis: 22, diasDescanso: 4,
  });

  it("calcula a hora e o minuto", () => {
    expect(r.valorHora).toBeCloseTo(10, 8);
    expect(r.valorMinuto).toBeCloseTo(10 / 60, 10);
  });

  it("aplica 50% e 100% sobre o minuto normal", () => {
    expect(r.valorExtras50).toBeCloseTo(150, 8);
    expect(r.valorExtras100).toBeCloseTo(40, 8);
    expect(r.totalExtras).toBeCloseTo(190, 8);
  });

  it("calcula o DSR sobre o total das extras", () => {
    expect(r.dsrSobreExtras).toBeCloseTo((190 / 22) * 4, 8);
  });

  it("o total é extras mais DSR", () => {
    expect(r.total).toBeCloseTo(190 + (190 / 22) * 4, 8);
  });

  it("avisa que a fórmula do DSR ainda é provisória", () => {
    // O sistema marca isso desde antes desta calculadora. Enquanto marcar,
    // a tela tem de dizer — mostrar como definitivo seria mentir.
    expect(r.dsrProvisorio).toBe(true);
  });

  it("sem extras, não há extras nem DSR", () => {
    const z = calcularFolha({ salario: 2200, diasUteis: 22, diasDescanso: 4 });
    expect(z.totalExtras).toBe(0);
    expect(z.dsrSobreExtras).toBe(0);
    expect(z.total).toBe(0);
    // Mas o valor da hora continua valendo — é o que se costuma querer saber.
    expect(z.valorHora).toBeCloseTo(10, 8);
  });

  it("sem dias úteis informados, sai extras sem DSR em vez de erro", () => {
    const semDias = calcularFolha({ salario: 2200, ex50Min: 600 });
    expect(semDias.valorExtras50).toBeCloseTo(150, 8);
    expect(semDias.dsrSobreExtras).toBe(0);
  });
});
