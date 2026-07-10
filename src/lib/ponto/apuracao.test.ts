import { describe, it, expect } from "vitest";
import * as XLSX from "xlsx";
import {
  buildExtratoAoA,
  buildResumoMesAoA,
  EXTRATO_HEADER_ROW,
  EXTRATO_NT_COL,
  EXTRATO_SETOR_COL,
  montarAbaPontoWS,
  RESUMO_HEADER_ROW,
  RESUMO_NT_COL,
  RESUMO_SETOR_COL,
  totaisFicha,
} from "./apuracao";
import { fmtHM } from "./calculo";
import type { Ficha, Empresa } from "./types";

/* ---------- fixtures ---------- */

const empresa: Empresa = {
  id: "e1", nome: "Acme LTDA", cidade: "Curitiba", uf: "PR",
  jSem: 8, jSex: 8, jSab: 4, tol: 5, corpus: false, carnaval: false,
  feriadosExtras: [], setores: ["Produção", "Administrativo"], funcionarios: [],
};

// Ficha com 2 dias, um deles com turno noturno virando meia-noite:
// dia 1: 22:00–06:00 (420 min noturnas, 480 min trabalhadas)
// dia 2: 08:00–17:00 (0 noturnas, 540 min trabalhadas, jornada 8h = 480 prev → +60 extra)
const fichaBase: Ficha = {
  id: "f1", empresaId: "e1", funcionarioId: "u1", funcionario: "Maria",
  setor: "Produção",
  mes: 3, ano: 2025,
  jornada: { sem: 8, sex: 8, sab: 4, tol: 5, confirmada: true },
  dias: {
    1: { m: ["22:00", "06:00"] },
    2: { m: ["08:00", "17:00"] },
  },
  obs: [], status: "rascunho", fechadaEm: null,
};

/* ---------- totais ---------- */

describe("totaisFicha — noturnas separadas de extras/faltas", () => {
  it("acumula noturnas do turno que vira meia-noite sem interferir em extras", () => {
    const t = totaisFicha(fichaBase, empresa);
    expect(t.nt).toBe(420);
    expect(t.ex).toBeGreaterThan(0);
    expect(t.fa).toBeGreaterThanOrEqual(0);
  });
});

/* ---------- extrato ---------- */

describe("Extrato de banco de horas — coluna Noturnas", () => {
  const totais = totaisFicha(fichaBase, empresa);
  const comAcum = [{ fx: fichaBase, t: totais, fech: true, ac: totais.liq }];
  const rows = buildExtratoAoA("Acme LTDA", "Maria", comAcum);

  it("expõe a coluna 'Noturnas' no cabeçalho na posição correta", () => {
    expect(rows[EXTRATO_HEADER_ROW][EXTRATO_NT_COL]).toBe("Noturnas");
  });

  it("preenche a célula de Noturnas com o valor em hh:mm (fmtHM)", () => {
    const linhaFicha = rows[EXTRATO_HEADER_ROW + 1];
    expect(linhaFicha[EXTRATO_NT_COL]).toBe(fmtHM(totais.nt || 0));
    // 420 min = 7:00
    expect(linhaFicha[EXTRATO_NT_COL]).toBe("7:00");
  });

  it("aceita totais acumulados em horas (formato H:MM com H > 24)", () => {
    const t = { tw: 9150, tp: 0, ex: 9150, fa: 0, liq: 9150, nt: 9150 };
    const r = buildExtratoAoA("X", "Y", [{ fx: fichaBase, t, fech: true, ac: 9150 }]);
    // 9150 min = 152:30
    expect(r[EXTRATO_HEADER_ROW + 1][EXTRATO_NT_COL]).toBe("152:30");
  });

  it("mostra 0:00 quando não há noturnas", () => {
    const t = { tw: 480, tp: 480, ex: 0, fa: 0, liq: 0, nt: 0 };
    const r = buildExtratoAoA("X", "Y", [{ fx: fichaBase, t, fech: true, ac: 0 }]);
    expect(r[EXTRATO_HEADER_ROW + 1][EXTRATO_NT_COL]).toBe("0:00");
  });

  it("inclui a coluna 'Setor' e grava o setor fixado na ficha", () => {
    expect(rows[EXTRATO_HEADER_ROW][EXTRATO_SETOR_COL]).toBe("Setor");
    expect(rows[EXTRATO_HEADER_ROW + 1][EXTRATO_SETOR_COL]).toBe("Produção");
  });

  it("mostra '—' quando a ficha não tem setor definido", () => {
    const semSetor = { ...fichaBase, setor: undefined };
    const t = totaisFicha(semSetor, empresa);
    const r = buildExtratoAoA("X", "Y", [{ fx: semSetor, t, fech: true, ac: t.liq }]);
    expect(r[EXTRATO_HEADER_ROW + 1][EXTRATO_SETOR_COL]).toBe("—");
  });
});

/* ---------- resumo mensal ---------- */

describe("Resumo mensal (Excel) — coluna Noturnas", () => {
  const totais = totaisFicha(fichaBase, empresa);
  const rows = buildResumoMesAoA(empresa, [{ f: fichaBase, t: totais }], fichaBase.mes, fichaBase.ano);

  it("inclui 'Noturnas' no cabeçalho", () => {
    expect(rows[RESUMO_HEADER_ROW][RESUMO_NT_COL]).toBe("Noturnas");
  });

  it("preenche a linha do funcionário com noturnas em hh:mm", () => {
    expect(rows[RESUMO_HEADER_ROW + 1][RESUMO_NT_COL]).toBe(fmtHM(totais.nt || 0));
    expect(rows[RESUMO_HEADER_ROW + 1][RESUMO_NT_COL]).toBe("7:00");
  });

  it("totaliza noturnas na linha TOTAL", () => {
    const totalRow = rows[rows.length - 1];
    expect(totalRow[0]).toBe("TOTAL");
    expect(totalRow[RESUMO_NT_COL]).toBe(fmtHM(totais.nt || 0));
  });

  it("inclui a coluna 'Setor' entre Funcionário e Trabalhado", () => {
    expect(rows[RESUMO_HEADER_ROW][RESUMO_SETOR_COL]).toBe("Setor");
    expect(rows[RESUMO_HEADER_ROW + 1][RESUMO_SETOR_COL]).toBe("Produção");
  });
});

/* ---------- worksheet do cartão individual ---------- */

describe("montarAbaPontoWS — célula de Noturnas com formato [h]:mm", () => {
  const { ws, ntRow, ntCol } = montarAbaPontoWS(fichaBase, empresa);
  const addr = XLSX.utils.encode_cell({ r: ntRow - 1, c: ntCol - 1 });
  const cell = ws[addr];
  const labelCell = ws[XLSX.utils.encode_cell({ r: ntRow - 1, c: 0 })];

  it("gera o rótulo 'Total Horas Noturnas (22h–5h):'", () => {
    expect(labelCell?.v).toBe("Total Horas Noturnas (22h–5h):");
  });

  it("armazena o valor como número (fração do dia) com formato [h]:mm", () => {
    expect(cell).toBeDefined();
    expect(cell.t).toBe("n");
    expect(cell.z).toBe("[h]:mm");
    // 420 min / 1440 min por dia
    expect(cell.v).toBeCloseTo(420 / 1440, 10);
  });

  it("bloco rotulado como 'EXTRAS, NOTURNAS E FALTAS' antecede a célula", () => {
    const header = ws[XLSX.utils.encode_cell({ r: ntRow - 1 - 2, c: 0 })];
    expect(header?.v).toBe("EXTRAS, NOTURNAS E FALTAS (sem compensar entre si)");
  });

  it("mantém células adjacentes 'Total Horas Extras:' e 'Total Horas Faltantes:' com formato [h]:mm", () => {
    const extras = ws[XLSX.utils.encode_cell({ r: ntRow - 2, c: 1 })];
    const faltas = ws[XLSX.utils.encode_cell({ r: ntRow, c: 1 })];
    expect(extras.z).toBe("[h]:mm");
    expect(faltas.z).toBe("[h]:mm");
  });
});
