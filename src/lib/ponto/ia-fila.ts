/*
 * Como as 5 leituras do cartão vão ao provedor.
 *
 * Elas saíam todas ao mesmo tempo. O gateway do Lovable aguentava; a faixa
 * gratuita do Google não — cinco chamadas simultâneas ao mesmo modelo estouram
 * o limite por minuto na PRIMEIRA tentativa, antes de qualquer leitura sair.
 * O escritório viu "Limite de leituras por minuto atingido" sem ter usado nada.
 *
 * Duas medidas, e as duas são necessárias:
 *
 * 1. um teto de quantas correm juntas, para não estourar por rajada;
 * 2. recuo progressivo quando o provedor recusa por limite, porque mesmo
 *    espaçadas as chamadas podem esbarrar na cota de quem está no plano
 *    gratuito.
 *
 * Arquivo separado e sem dependência de rede: `ia.functions.ts` importa o
 * middleware de sessão pelo atalho `@/`, que o vitest não resolve. Aqui a
 * lógica de espera fica testável sem esperar de verdade — `dormir` entra por
 * parâmetro justamente para o teste poder passar uma função que não dorme.
 */

export type OpcoesRepeticao = {
  /** Quantas tentativas no total, contando a primeira. */
  tentativas?: number;
  /** Espera inicial em ms; dobra a cada recusa. */
  baseMs?: number;
  /** Decide se vale tentar de novo. Por padrão, só em recusa por limite. */
  deveRepetir?: (erro: any) => boolean;
  /** Injetável para o teste não esperar de verdade. */
  dormir?: (ms: number) => Promise<void>;
};

const dormirDeVerdade = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Recusa por excesso de requisições. É a única que vale repetir sozinho. */
export const ehLimite = (erro: any): boolean => erro?.status === 429;

export async function tentarComRecuo<T>(fn: () => Promise<T>, opts: OpcoesRepeticao = {}): Promise<T> {
  const tentativas = opts.tentativas ?? 3;
  const baseMs = opts.baseMs ?? 1500;
  const deveRepetir = opts.deveRepetir ?? ehLimite;
  const dormir = opts.dormir ?? dormirDeVerdade;

  let ultimo: any;
  for (let i = 0; i < tentativas; i++) {
    try {
      return await fn();
    } catch (err) {
      ultimo = err;
      // Na última volta não adianta esperar: ninguém vai tentar depois.
      if (i === tentativas - 1 || !deveRepetir(err)) throw err;
      await dormir(baseMs * 2 ** i);
    }
  }
  throw ultimo;
}

/**
 * Roda as tarefas com um teto de quantas correm juntas.
 *
 * Devolve na MESMA ordem da entrada, e nunca rejeita: cada posição traz
 * `{ ok: true, valor }` ou `{ ok: false, erro }`. Quem chama precisa saber
 * quais leituras deram certo para conciliar as que sobraram — uma promessa
 * rejeitada perderia as outras quatro.
 */
export type Resultado<T> = { ok: true; valor: T } | { ok: false; erro: any };

export async function comLimite<T>(
  tarefas: Array<() => Promise<T>>,
  limite = 2,
): Promise<Array<Resultado<T>>> {
  const saida: Array<Resultado<T>> = new Array(tarefas.length);
  let proxima = 0;

  const trabalhador = async () => {
    for (;;) {
      const i = proxima++;
      if (i >= tarefas.length) return;
      try { saida[i] = { ok: true, valor: await tarefas[i]!() }; }
      catch (erro) { saida[i] = { ok: false, erro }; }
    }
  };

  const quantos = Math.max(1, Math.min(limite, tarefas.length));
  await Promise.all(Array.from({ length: quantos }, trabalhador));
  return saida;
}
