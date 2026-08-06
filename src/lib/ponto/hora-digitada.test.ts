import { describe, it, expect } from "vitest";
import { digitarHora, parseTime, normTime } from "./calculo";

/*
 * A célula de hora da grade aceitava texto livre: dava para escrever "080000",
 * "as 8h" ou um mês inteiro de bobagem, e só no blur se descobria que nada
 * daquilo virava hora. O teto de quatro dígitos é o do próprio HH:MM.
 */

describe("digitarHora", () => {
  it("descarta tudo que não é dígito", () => {
    expect(digitarHora("as 8h")).toBe("8");
    expect(digitarHora("abc")).toBe("");
    expect(digitarHora("-8")).toBe("8");
  });

  it("para em quatro dígitos, por mais que se digite", () => {
    expect(digitarHora("080000")).toBe("08:00");
    expect(digitarHora("123456789")).toBe("12:34");
  });

  it("põe o dois-pontos só no quarto dígito", () => {
    expect(digitarHora("0")).toBe("0");
    expect(digitarHora("08")).toBe("08");
    expect(digitarHora("083")).toBe("083");
    expect(digitarHora("0830")).toBe("08:30");
  });

  it("aceita um horário colado, com ou sem dois-pontos", () => {
    expect(digitarHora("08:00")).toBe("08:00");
    expect(digitarHora("08h00")).toBe("08:00");
    // "8:30" tem três dígitos, então fica cru — e o blur normaliza para 08:30,
    // porque `parseTime` lê "830" como 8:30. Ver o contrato mais abaixo.
    expect(digitarHora("8:30")).toBe("830");
  });

  it("deixa apagar a célula", () => {
    expect(digitarHora("")).toBe("");
    expect(digitarHora(undefined as any)).toBe("");
  });

  it("nunca devolve mais que HH:MM", () => {
    for (const v of ["1", "12", "123", "1234", "12345", "12:34:56", "999999"]) {
      expect(digitarHora(v).length).toBeLessThanOrEqual(5);
    }
  });
});

/*
 * O ponto delicado: `parseTime` já entendia "830" como 8:30, e quem lança ponto
 * digita três dígitos o tempo todo. Formatar antes do quarto dígito quebraria
 * essa gente — daí os testes abaixo, que são o contrato entre as duas funções.
 */
describe("o que se digita continua virando hora", () => {
  it("três dígitos seguem valendo, como antes", () => {
    expect(parseTime(digitarHora("830"))).toBe(8 * 60 + 30);
    expect(normTime(digitarHora("830"))).toBe("08:30");
  });

  it("quatro dígitos chegam prontos", () => {
    expect(parseTime(digitarHora("0830"))).toBe(8 * 60 + 30);
    expect(parseTime(digitarHora("2359"))).toBe(23 * 60 + 59);
  });

  it("hora impossível continua não parseando — é o que o aviso da grade mostra", () => {
    expect(parseTime(digitarHora("2500"))).toBeNull();
    expect(parseTime(digitarHora("0870"))).toBeNull();
  });
});
