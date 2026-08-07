import { describe, it, expect } from "vitest";
import { comLimite, tentarComRecuo, ehLimite } from "./ia-fila";

/*
 * As 5 leituras do cartão saíam todas de uma vez. O gateway do Lovable
 * aguentava; a faixa gratuita do Google recusou logo na primeira tentativa, e
 * o escritório viu "Limite de leituras por minuto atingido" sem ter usado nada.
 *
 * `dormir` entra por parâmetro para estes testes não esperarem de verdade —
 * um teste de recuo progressivo que dorme 1,5s + 3s + 6s é um teste que
 * ninguém roda.
 */

const naoDorme = async () => {};
const recusa = (status: number) => Object.assign(new Error(`ia_${status}`), { status });

describe("tentarComRecuo", () => {
  it("não repete o que deu certo de primeira", async () => {
    let chamadas = 0;
    const r = await tentarComRecuo(async () => { chamadas++; return "ok"; }, { dormir: naoDorme });
    expect(r).toBe("ok");
    expect(chamadas).toBe(1);
  });

  it("repete quando o provedor recusa por limite, e devolve o acerto", async () => {
    let chamadas = 0;
    const r = await tentarComRecuo(async () => {
      chamadas++;
      if (chamadas < 3) throw recusa(429);
      return "ok";
    }, { dormir: naoDorme });
    expect(r).toBe("ok");
    expect(chamadas).toBe(3);
  });

  it("NÃO repete erro que repetir não resolve", async () => {
    // 401 é chave errada. Repetir três vezes só demora mais para dar o mesmo
    // erro — e some com o sinal de que o problema é a credencial.
    let chamadas = 0;
    await expect(tentarComRecuo(async () => { chamadas++; throw recusa(401); }, { dormir: naoDorme }))
      .rejects.toThrow();
    expect(chamadas).toBe(1);
  });

  it("desiste depois do teto e propaga o erro de verdade", async () => {
    let chamadas = 0;
    await expect(
      tentarComRecuo(async () => { chamadas++; throw recusa(429); }, { tentativas: 3, dormir: naoDorme }),
    ).rejects.toMatchObject({ status: 429 });
    expect(chamadas).toBe(3);
  });

  it("a espera dobra a cada recusa, e não espera depois da última", async () => {
    const esperas: number[] = [];
    await expect(
      tentarComRecuo(async () => { throw recusa(429); }, {
        tentativas: 3, baseMs: 1000,
        dormir: async (ms) => { esperas.push(ms); },
      }),
    ).rejects.toThrow();
    expect(esperas).toEqual([1000, 2000]);
  });

  it("ehLimite só reconhece 429", () => {
    expect(ehLimite(recusa(429))).toBe(true);
    expect(ehLimite(recusa(500))).toBe(false);
    expect(ehLimite(new Error("rede caiu"))).toBe(false);
  });
});

describe("comLimite", () => {
  it("nunca deixa mais tarefas correndo do que o teto", async () => {
    let correndo = 0, pico = 0;
    const tarefas = Array.from({ length: 5 }, () => async () => {
      correndo++; pico = Math.max(pico, correndo);
      await new Promise((r) => setTimeout(r, 5));
      correndo--;
      return "ok";
    });
    await comLimite(tarefas, 2);
    expect(pico, "cinco de uma vez é o que estourava a cota").toBeLessThanOrEqual(2);
  });

  it("uma falha não derruba as outras, e a ordem é preservada", async () => {
    // Cada leitura é um voto: perder as quatro boas porque uma falhou
    // inviabilizaria a conciliação por maioria, que é a qualidade do recurso.
    const tarefas = [
      async () => "a",
      async () => { throw recusa(429); },
      async () => "c",
    ];
    const r = await comLimite(tarefas, 2);
    expect(r[0]).toEqual({ ok: true, valor: "a" });
    expect(r[1]!.ok).toBe(false);
    expect(r[2]).toEqual({ ok: true, valor: "c" });
  });

  it("roda tudo mesmo com teto maior que a quantidade de tarefas", async () => {
    const r = await comLimite([async () => 1, async () => 2], 10);
    expect(r).toEqual([{ ok: true, valor: 1 }, { ok: true, valor: 2 }]);
  });

  it("lista vazia não trava", async () => {
    expect(await comLimite([], 2)).toEqual([]);
  });
});
