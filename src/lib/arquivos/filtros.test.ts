import { describe, it, expect } from "vitest";
import { filtroPadraoDe, filtroVazio, normalizarPasta, rotuloModulo, type FiltroArquivos } from "./filtros";

const f = (p: Partial<FiltroArquivos>): FiltroArquivos => ({
  id: p.id || "x", nome: p.nome || "n", modulo: p.modulo || "rh", pasta: p.pasta || "",
  tipo: p.tipo || "todos", ext: p.ext || "", periodo: p.periodo || "todos",
  padrao: p.padrao ?? false, ordem: p.ordem ?? 0,
});

describe("filtroPadraoDe", () => {
  it("pega o padrão do painel de quem está usando", () => {
    const lista = [f({ id: "a", modulo: "rh", padrao: true }), f({ id: "b", modulo: "fiscal", padrao: true })];
    expect(filtroPadraoDe(lista, ["fiscal"])?.id).toBe("b");
  });

  it("ignora painel a que a pessoa não pertence", () => {
    const lista = [f({ id: "a", modulo: "contabil", padrao: true })];
    // Sem padrão do painel dela, cai no primeiro padrão que a RLS deixou ver —
    // um atalho errado é irritante, nenhum atalho é pior.
    expect(filtroPadraoDe(lista, ["rh"])?.id).toBe("a");
  });

  it("não inventa padrão quando não há nenhum", () => {
    expect(filtroPadraoDe([f({ padrao: false })], ["rh"])).toBeNull();
    expect(filtroPadraoDe([], ["rh"])).toBeNull();
  });

  /*
   * Quem acumula setores precisa de resultado previsível: sem uma ordem
   * declarada, o padrão dependeria da ordem em que o banco devolveu as linhas,
   * e a tela abriria diferente sem nada ter mudado.
   */
  it("com vários painéis, a ordem é a declarada, não a do banco", () => {
    const lista = [f({ id: "fis", modulo: "fiscal", padrao: true }), f({ id: "rh", modulo: "rh", padrao: true })];
    expect(filtroPadraoDe(lista, ["fiscal", "rh"])?.id).toBe("rh");
    expect(filtroPadraoDe([...lista].reverse(), ["fiscal", "rh"])?.id).toBe("rh");
  });
});

describe("filtroVazio", () => {
  it("nasce sem recorte nenhum, para o formulário não esconder regra", () => {
    const v = filtroVazio();
    expect(v).toMatchObject({ pasta: "", tipo: "todos", ext: "", periodo: "todos", padrao: false });
  });
});

describe("normalizarPasta", () => {
  it("tira as barras das pontas — a mesma pasta escrita de três jeitos é uma só", () => {
    expect(normalizarPasta("/Recursos Humanos/")).toBe("Recursos Humanos");
    expect(normalizarPasta("Recursos Humanos")).toBe("Recursos Humanos");
    expect(normalizarPasta("")).toBe("");
  });

  it("preserva as barras do meio, que são a hierarquia", () => {
    expect(normalizarPasta("/RH/Admissões/")).toBe("RH/Admissões");
  });
});

describe("rotuloModulo", () => {
  it("traduz o módulo, e devolve o próprio código quando não conhece", () => {
    expect(rotuloModulo("rh")).toBe("Recursos Humanos");
    expect(rotuloModulo("inventado")).toBe("inventado");
  });
});
