import { describe, it, expect } from "vitest";
import { minutosDeDuracao, digitarDuracao, parseTime } from "./calculo";

/*
 * O recibo calcula por minuto, mas o escritório recebe o aviso em horas. Esta
 * é a conversão que antes era feita de cabeça, com o salário do outro lado.
 */

describe("minutosDeDuracao", () => {
  it("lê horas e minutos", () => {
    expect(minutosDeDuracao("12:30")).toBe(750);
    expect(minutosDeDuracao("0:45")).toBe(45);
    expect(minutosDeDuracao("8:00")).toBe(480);
  });

  it("lê horas inteiras", () => {
    expect(minutosDeDuracao("12")).toBe(720);
    expect(minutosDeDuracao("1")).toBe(60);
  });

  it("lê o 'h' que se escreve à mão", () => {
    expect(minutosDeDuracao("12h30")).toBe(750);
    expect(minutosDeDuracao("12H30")).toBe(750);
    expect(minutosDeDuracao("12h")).toBe(720);
  });

  it("lê horas decimais, com vírgula ou ponto", () => {
    expect(minutosDeDuracao("12,5")).toBe(750);
    expect(minutosDeDuracao("12.5")).toBe(750);
    expect(minutosDeDuracao("1,25")).toBe(75);
  });

  it("apagar o campo é zerar, não errar", () => {
    expect(minutosDeDuracao("")).toBe(0);
    expect(minutosDeDuracao(null)).toBe(0);
  });

  it("devolve null no que não dá para ler", () => {
    expect(minutosDeDuracao("doze")).toBeNull();
    expect(minutosDeDuracao("12:75")).toBeNull();
  });

  /*
   * O motivo de esta função existir separada de `parseTime`: extra é duração,
   * não hora do relógio. Trinta horas de extra num mês é rotina, e `parseTime`
   * recusa qualquer coisa acima de 23:59. Se um dia alguém quiser unificar as
   * duas, este teste é o que explica por que não dá.
   */
  it("não tem teto de 24 horas, ao contrário de parseTime", () => {
    expect(minutosDeDuracao("30:00")).toBe(1800);
    expect(minutosDeDuracao("120")).toBe(7200);
    expect(parseTime("30:00")).toBeNull();
  });
});

describe("digitarDuracao", () => {
  it("deixa passar dígito, dois-pontos e a vírgula decimal", () => {
    expect(digitarDuracao("12:30")).toBe("12:30");
    expect(digitarDuracao("12,5")).toBe("12,5");
    // O "h" fica: sem ele "12h30" viraria "1230", que a leitura entende como
    // 1230 horas em vez de 12:30.
    expect(digitarDuracao("12h30")).toBe("12h30");
    expect(digitarDuracao("abc")).toBe("");
  });

  it("não deixa o campo crescer sem fim", () => {
    expect(digitarDuracao("123456789").length).toBeLessThanOrEqual(7);
  });
});
