import { describe, it, expect, beforeEach } from "vitest";
import { calcDia, ocorrenciaAbona, rotuloOcorrencia, setRubricasGlobais } from "./calculo";
import type { Jornada } from "./types";

/*
 * O que este arquivo investiga: a rubrica mora no localStorage (rubricas.ts),
 * mas o id dela é gravado dentro da ficha, que mora no Supabase. Duas máquinas
 * do escritório não compartilham localStorage — então a mesma ficha pode apurar
 * diferente em cada uma.
 */

const jornada: Jornada = { sem: 8, sex: 8, sab: 4, tol: 0 } as Jornada;
const SEGUNDA = 1;
const semBatidas = { m: ["", ""], t: ["", ""], e: ["", ""] };

// Uma rubrica criada pelo escritório: acordo do funcionário com o patrão.
const ACORDO = { id: "rb_m8x2k1qz", nome: "Acordo de compensação", efeito: "abona" as const };

beforeEach(() => setRubricasGlobais([]));

describe("rubrica criada numa máquina, ficha aberta em outra", () => {
  it("na máquina que criou, o dia é abonado", () => {
    setRubricasGlobais([ACORDO]);
    const c = calcDia({ ...semBatidas, oc: ACORDO.id } as never, SEGUNDA, false, jornada, 0);
    expect(c.prev).toBe(0);
    expect(c.saldo).toBe(0);
  });

  it("na máquina sem a rubrica, o MESMO dia vira falta de 8h", () => {
    setRubricasGlobais([]); // outro computador do escritório
    const c = calcDia({ ...semBatidas, oc: ACORDO.id } as never, SEGUNDA, false, jornada, 0);
    expect(c.prev).toBe(480);
    expect(c.saldo).toBe(-480);
  });

  it("e o rótulo na grade vira o id cru", () => {
    setRubricasGlobais([]);
    expect(rotuloOcorrencia(ACORDO.id)).toBe("rb_m8x2k1qz");
  });
});

describe("editar o efeito de uma rubrica já usada", () => {
  it("muda a apuração de fichas antigas que a usam", () => {
    setRubricasGlobais([ACORDO]);
    const antes = calcDia({ ...semBatidas, oc: ACORDO.id } as never, SEGUNDA, false, jornada, 0);

    setRubricasGlobais([{ ...ACORDO, efeito: "desconta" }]);
    const depois = calcDia({ ...semBatidas, oc: ACORDO.id } as never, SEGUNDA, false, jornada, 0);

    expect(antes.prev).toBe(0);
    expect(depois.prev).toBe(480);
  });
});

describe("as da CLT não têm esse problema", () => {
  it("porque o id delas é o próprio nome, que calculo.ts conhece", () => {
    setRubricasGlobais([]);
    expect(ocorrenciaAbona("FÉRIAS")).toBe(true);
    expect(ocorrenciaAbona("FALTA (injustificada)")).toBe(false);
  });
});
