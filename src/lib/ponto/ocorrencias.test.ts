import { describe, it, expect } from "vitest";
import { OCORRENCIAS, OC_ZERA, calcDia, ocorrenciaAbona, rotuloOcorrencia } from "./calculo";
import type { Jornada, OcorrenciaEmpresa } from "./types";

const jornada: Jornada = { sem: 8, sex: 8, sab: 4, tol: 0 } as Jornada;
const SEGUNDA = 1;

// Ocorrências desta empresa: o caminhoneiro com descanso obrigatório.
const daEmpresa: OcorrenciaEmpresa[] = [
  { nome: "Descanso obrigatório", efeito: "abona" },
  { nome: "Suspensão disciplinar", efeito: "desconta" },
];

describe("ocorrenciaAbona", () => {
  it("as da CLT que zeram o dia continuam zerando", () => {
    for (const oc of OC_ZERA) expect(ocorrenciaAbona(oc), oc).toBe(true);
  });

  it("FALTA não abona — o dia continua devido", () => {
    expect(ocorrenciaAbona("FALTA (injustificada)")).toBe(false);
  });

  it("dia sem ocorrência não abona", () => {
    expect(ocorrenciaAbona("")).toBe(false);
  });

  it("ocorrência da empresa vale conforme o efeito cadastrado", () => {
    expect(ocorrenciaAbona("Descanso obrigatório", daEmpresa)).toBe(true);
    expect(ocorrenciaAbona("Suspensão disciplinar", daEmpresa)).toBe(false);
  });

  it("a CLT tem precedência: cadastro da empresa não sobrescreve", () => {
    const sabotagem: OcorrenciaEmpresa[] = [
      { nome: "FÉRIAS", efeito: "desconta" },
      { nome: "FALTA (injustificada)", efeito: "abona" },
    ];
    expect(ocorrenciaAbona("FÉRIAS", sabotagem)).toBe(true);
    expect(ocorrenciaAbona("FALTA (injustificada)", sabotagem)).toBe(false);
  });

  it("nome desconhecido não abona — conservador para ficha antiga", () => {
    expect(ocorrenciaAbona("Ocorrência que foi removida", daEmpresa)).toBe(false);
  });
});

describe("calcDia com ocorrência", () => {
  const semBatidas = { m: ["", ""], t: ["", ""], e: ["", ""] };

  it("sem o parâmetro novo, o comportamento é o de antes", () => {
    expect(calcDia({ ...semBatidas, oc: "FÉRIAS" } as never, SEGUNDA, false, jornada, 0).prev).toBe(0);
    expect(calcDia({ ...semBatidas, oc: "FALTA (injustificada)" } as never, SEGUNDA, false, jornada, 0).prev).toBe(480);
  });

  it("ocorrência da empresa que abona zera as horas previstas", () => {
    const c = calcDia({ ...semBatidas, oc: "Descanso obrigatório" } as never, SEGUNDA, false, jornada, 0, daEmpresa);
    expect(c.prev).toBe(0);
    expect(c.saldo).toBe(0);
  });

  it("ocorrência da empresa que desconta mantém o dia devido", () => {
    const c = calcDia({ ...semBatidas, oc: "Suspensão disciplinar" } as never, SEGUNDA, false, jornada, 0, daEmpresa);
    expect(c.prev).toBe(480);
    expect(c.saldo).toBe(-480);
  });

  it("a mesma ocorrência em empresa que não a cadastrou não abona", () => {
    const c = calcDia({ ...semBatidas, oc: "Descanso obrigatório" } as never, SEGUNDA, false, jornada, 0, []);
    expect(c.prev).toBe(480);
  });
});

describe("rotuloOcorrencia", () => {
  it("encurta o nome da CLT para caber na linha", () => {
    expect(rotuloOcorrencia("FALTA (injustificada)")).toBe("Falta injustificada");
    expect(rotuloOcorrencia("ATESTADO")).toBe("Atestado");
    expect(rotuloOcorrencia("NÃO ADMITIDO")).toBe("Não admitido");
  });

  it("não estraga nome cadastrado pelo escritório", () => {
    expect(rotuloOcorrencia("Descanso obrigatório")).toBe("Descanso obrigatório");
  });

  it("string vazia continua vazia", () => {
    expect(rotuloOcorrencia("")).toBe("");
  });
});

describe("a lista da CLT é a mesma nos dois usos", () => {
  it("tudo que zera o dia está na lista de ocorrências", () => {
    for (const oc of OC_ZERA) expect(OCORRENCIAS).toContain(oc);
  });
});
