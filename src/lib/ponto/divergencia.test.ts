import { describe, it, expect } from "vitest";
import { calcDia as calcDiaTela } from "./apuracao-tela";
import { calcDia as calcDiaLib } from "./calculo";
import type { Jornada } from "./types";

/*
 * Existem DUAS apurações neste projeto, e elas não calculam igual.
 *
 *   `apuracao-tela.ts`  → a grade, o fechamento do mês e o recibo. É a que roda.
 *   `calculo.ts`        → `apuracao.ts` e `xlsx.ts`, que ninguém importa.
 *
 * A segunda parece a canônica: mora em lib/, tem JSDoc caprichado e tinha todos
 * os testes. É a mais pobre das duas.
 *
 * Este arquivo não conserta nada — ele mede a diferença, para que ninguém
 * "unifique" as duas na direção intuitiva e zere a folha de quem trabalha à
 * noite. Quando a unificação acontecer, é este arquivo que some.
 */

const JOR: Jornada = { sem: 8, sex: 8, sab: 4, tol: 10, confirmada: true };

describe("as duas calcDia divergem — enquanto as duas existirem, isto fica travado", () => {
  it("virada de meia-noite: a tela conta o turno, a de lib joga fora", () => {
    const dia = { m: ["22:00", "02:00"], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };

    expect(calcDiaTela(dia, 3, false, JOR, 10).worked, "tela: 4 horas").toBe(240);
    expect(calcDiaLib(dia as any, 3, false, JOR, 10).worked, "lib: some").toBe(0);

    // E o pior: a de lib não marca `incompleto`, porque os dois lados do par
    // existem. O turno inteiro desaparece sem uma única marca na tela.
    expect(calcDiaLib(dia as any, 3, false, JOR, 10).incompleto).toBe(false);
  });

  it("par suspeito: a tela descarta, a de lib soma", () => {
    // 17 horas seguidas quase sempre é erro de digitação, não jornada.
    const dia = { m: ["05:00", "22:30"], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };

    expect(calcDiaTela(dia, 3, false, JOR, 10).worked).toBe(0);
    expect(calcDiaTela(dia, 3, false, JOR, 10).suspeito).toBe(true);
    expect(calcDiaLib(dia as any, 3, false, JOR, 10).worked, "lib soma as 17h30 como jornada").toBe(1050);
  });

  it("noturno: a de lib nem calcula", () => {
    const dia = { m: ["22:00", "06:00"], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
    expect(calcDiaTela(dia, 3, false, JOR, 10).noturno).toBe(420);
    expect(calcDiaLib(dia as any, 3, false, JOR, 10)).not.toHaveProperty("noturno");
  });

  it("modo diárias não existe na de lib", () => {
    const vazio = { m: ["", ""], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
    // Na tela, diarista sem marcação não deve 8 horas.
    expect(calcDiaTela(vazio, 3, false, JOR, 10, true).prev).toBe(0);
    expect(calcDiaLib(vazio as any, 3, false, JOR, 10).prev).toBe(480);
  });

  /*
   * A armadilha mais fácil de cair: o SEXTO parâmetro quer dizer coisas
   * diferentes nas duas. Na tela é `diariasMode` (boolean); na de lib é
   * `ocorrenciasEmpresa` (lista). Trocar um import de lugar não daria erro de
   * tipo em JavaScript e mudaria silenciosamente o resultado.
   */
  it("o sexto parâmetro significa coisas diferentes nas duas", () => {
    const vazio = { m: ["", ""], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
    const ocorrencias = [{ nome: "Descanso obrigatório", efeito: "abona" as const }];

    // Passar a lista de ocorrências no lugar do booleano: como lista não-vazia
    // é "truthy", a tela entende modo diárias e zera o previsto.
    expect(calcDiaTela(vazio, 3, false, JOR, 10, ocorrencias as any).prev).toBe(0);
    // Enquanto na de lib o mesmo argumento é lido como o que de fato é.
    expect(calcDiaLib(vazio as any, 3, false, JOR, 10, ocorrencias).prev).toBe(480);
  });

  it("no dia comum as duas concordam — a divergência é nas bordas", () => {
    const dia = { m: ["08:00", "12:00"], t: ["13:00", "17:00"], e: ["", ""], oc: "", inc: [], ok: false };
    const a = calcDiaTela(dia, 3, false, JOR, 10);
    const b = calcDiaLib(dia as any, 3, false, JOR, 10);
    expect([a.worked, a.prev, a.saldo]).toEqual([b.worked, b.prev, b.saldo]);
  });
});
