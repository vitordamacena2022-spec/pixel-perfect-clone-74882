import { describe, it, expect } from "vitest";
import { limparNome, mesmoNome } from "./texto";

/*
 * Nasceu de um caso real: no cadastro havia três empresas "The Best", e uma
 * delas estava gravada como "The Best " — com um espaço no fim. Na tela as três
 * eram idênticas; no banco, uma ordenava em lugar diferente das outras.
 */

describe("limparNome", () => {
  it("apara as pontas — o caso que aconteceu de verdade", () => {
    expect(limparNome("The Best ")).toBe("The Best");
    expect(limparNome("  Passos")).toBe("Passos");
    expect(limparNome("\tAgrovetor\n")).toBe("Agrovetor");
  });

  it("reduz espaço duplo do meio, que é igualmente invisível", () => {
    expect(limparNome("The  Best")).toBe("The Best");
    expect(limparNome("Maria   das   Dores")).toBe("Maria das Dores");
  });

  it("não mexe em maiúsculas — isso é decisão de quem cadastra", () => {
    expect(limparNome("The best")).toBe("The best");
    expect(limparNome("AGROVETOR")).toBe("AGROVETOR");
  });

  it("aguenta vazio e nulo", () => {
    expect(limparNome("")).toBe("");
    expect(limparNome(null)).toBe("");
    expect(limparNome(undefined)).toBe("");
    expect(limparNome("   ")).toBe("");
  });
});

describe("mesmoNome", () => {
  it("enxerga como iguais o que uma pessoa leria como igual", () => {
    expect(mesmoNome("The Best ", "The Best")).toBe(true);
    expect(mesmoNome("The Best", "the best")).toBe(true);
    expect(mesmoNome("Padrão", "padrao")).toBe(true);
    expect(mesmoNome("Produção", "PRODUCAO")).toBe(true);
  });

  it("não confunde nomes de fato diferentes", () => {
    expect(mesmoNome("The Best", "Passos")).toBe(false);
    expect(mesmoNome("Maria", "Mariana")).toBe(false);
    expect(mesmoNome("", "Passos")).toBe(false);
  });
});
