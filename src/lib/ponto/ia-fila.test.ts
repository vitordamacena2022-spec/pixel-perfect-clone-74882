import { describe, it, expect } from "vitest";
import { comLimite, tentarComRecuo, ehLimite, ehCotaDiaria, ehCotaZerada, esperaSugerida } from "./ia-fila";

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

  it("NÃO repete quando a cota estourada é a do DIA", async () => {
    // Um 429 por minuto e um por dia são quase idênticos, e o remédio é
    // oposto: esperar resolve um, e contra o outro só adia o mesmo erro.
    const erro = Object.assign(new Error("ia_429"), {
      status: 429,
      corpo: '{"error":{"code":429,"details":[{"quotaId":"GenerateRequestsPerDayPerProjectPerModel"}]}}',
    });
    let chamadas = 0;
    await expect(tentarComRecuo(async () => { chamadas++; throw erro; }, { dormir: naoDorme }))
      .rejects.toThrow();
    expect(chamadas, "insistir contra cota diária é só espera desperdiçada").toBe(1);
  });
});

describe("ehCotaDiaria", () => {
  const com = (corpo: string) => ({ status: 429, corpo });

  it("reconhece as formas que o Google usa", () => {
    expect(ehCotaDiaria(com('"quotaId":"GenerateRequestsPerDayPerProjectPerModel"'))).toBe(true);
    expect(ehCotaDiaria(com("Quota exceeded: requests per day"))).toBe(true);
    expect(ehCotaDiaria(com("limite de RPD atingido"))).toBe(true);
  });

  it("não confunde com a cota por minuto", () => {
    expect(ehCotaDiaria(com('"quotaId":"GenerateRequestsPerMinutePerProjectPerModel"'))).toBe(false);
    expect(ehCotaDiaria(com("requests per minute"))).toBe(false);
    expect(ehCotaDiaria({ status: 429 })).toBe(false);
  });
});

describe("ehCotaZerada", () => {
  // A resposta real que o Google devolveu ao escritório, depois de dias de
  // leitura quebrada e três diagnósticos errados meus.
  const REAL = 'Quota exceeded for metric: generativelanguage.googleapis.com/'
    + 'generate_content_free_tier_input_token_count, limit: 0, model: gemini-2.5-pro';

  it("reconhece o limite zero na resposta que o Google mandou de verdade", () => {
    expect(ehCotaZerada({ status: 429, corpo: REAL })).toBe(true);
  });

  it("não confunde com cota que existe e foi gasta", () => {
    expect(ehCotaZerada({ status: 429, corpo: "limit: 100, model: gemini-2.5-flash" })).toBe(false);
    expect(ehCotaZerada({ status: 429, corpo: "limit: 1000" })).toBe(false);
    expect(ehCotaZerada({ status: 429 })).toBe(false);
  });

  it("NÃO fica 30 segundos tentando contra um limite que é zero", () => {
    // Quatro tentativas com recuo de 4s dobrando dão ~28s de espera para
    // entregar o mesmo erro. É o "ele lê, passa um tempo e volta para o erro".
    const erro = Object.assign(new Error("ia_429"), { status: 429, corpo: REAL });
    let chamadas = 0;
    return expect(tentarComRecuo(async () => { chamadas++; throw erro; }, { dormir: naoDorme }))
      .rejects.toThrow()
      .then(() => expect(chamadas).toBe(1));
  });
});

describe("esperaSugerida", () => {
  it("prefere o retryDelay que o próprio Google mandou", () => {
    const erro = { corpo: '{"details":[{"@type":"...RetryInfo","retryDelay":"37s"}]}' };
    expect(esperaSugerida(erro, 0, 1000)).toBe(37_000);
  });

  it("cai no cabeçalho Retry-After quando o corpo não traz o campo", () => {
    expect(esperaSugerida({ corpo: "{}", retryAfter: "12" }, 0, 1000)).toBe(12_000);
  });

  it("sem nenhuma pista, usa o recuo exponencial", () => {
    expect(esperaSugerida({ corpo: "{}" }, 0, 1000)).toBe(1000);
    expect(esperaSugerida({ corpo: "{}" }, 2, 1000)).toBe(4000);
  });

  it("põe teto de 120s no que o provedor pedir", () => {
    // Honrar "600s" ao pé da letra penduraria a tela até alguém desistir.
    const erro = { corpo: '{"retryDelay":"600s"}' };
    expect(esperaSugerida(erro, 0, 1000)).toBe(120_000);
  });

  it("ignora Retry-After em formato de data, que não sabemos converter", () => {
    const erro = { corpo: "{}", retryAfter: "Wed, 21 Oct 2026 07:28:00 GMT" };
    expect(esperaSugerida(erro, 1, 1000)).toBe(2000);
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
