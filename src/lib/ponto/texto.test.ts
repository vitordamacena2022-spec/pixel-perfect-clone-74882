import { describe, it, expect } from "vitest";
import { limparNome, mesmoNome, ordenarPorGrupo } from "./texto";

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

describe("ordenarPorGrupo", () => {
  /*
   * O caso real: três "The Best" e uma "Passos", do mesmo dono, espalhadas numa
   * lista ordenada por nome.
   */
  const GRUPOS = [{ id: "g1", nome: "Grupo Passos" }, { id: "g2", nome: "Agro" }];
  const emp = (nome: string, grupoId: string | null = null) => ({ nome, grupoId });

  it("junta as empresas do mesmo grupo", () => {
    const lista = [
      emp("Agrovetor", "g2"),
      emp("The Best · Jaciara", "g1"),
      emp("Zebu Alimentos"),
      emp("Passos", "g1"),
    ];
    const nomes = ordenarPorGrupo(lista, GRUPOS).map((e) => e.nome);
    // "Agro" vem antes de "Grupo Passos" na ordem dos GRUPOS por nome.
    expect(nomes).toEqual(["Agrovetor", "Passos", "The Best · Jaciara", "Zebu Alimentos"]);
  });

  it("empresa sem grupo vai para o fim, e não misturada no meio", () => {
    const lista = [emp("Alfa"), emp("Zeta", "g1")];
    expect(ordenarPorGrupo(lista, GRUPOS).map((e) => e.nome)).toEqual(["Zeta", "Alfa"]);
  });

  it("dentro do mesmo grupo, o nome desempata", () => {
    const lista = [emp("Zeta", "g1"), emp("Alfa", "g1")];
    expect(ordenarPorGrupo(lista, GRUPOS).map((e) => e.nome)).toEqual(["Alfa", "Zeta"]);
  });

  it("não perde ninguém nem filtra nada — só troca a ordem", () => {
    const lista = [emp("A"), emp("B", "g1"), emp("C", "g2"), emp("D")];
    expect(ordenarPorGrupo(lista, GRUPOS)).toHaveLength(4);
    expect(ordenarPorGrupo([], GRUPOS)).toEqual([]);
  });

  it("grupo que não existe mais na lista é tratado como sem grupo", () => {
    // Grupo excluído: `ON DELETE SET NULL` limpa no banco, mas a tela pode ter
    // uma cópia antiga em memória por um instante.
    const lista = [emp("Fantasma", "apagado"), emp("Real", "g1")];
    expect(ordenarPorGrupo(lista, GRUPOS).map((e) => e.nome)).toEqual(["Real", "Fantasma"]);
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
