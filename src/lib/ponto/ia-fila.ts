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

/** Recusa por excesso de requisições. */
export const ehLimite = (erro: any): boolean => erro?.status === 429;

const textoDoErro = (erro: any): string =>
  `${erro?.corpo ?? ""} ${erro?.message ?? ""}`;

/**
 * Cota DIÁRIA estourada.
 *
 * Distinguir importa mais do que parece: um 429 por minuto e um 429 por dia
 * são byte a byte parecidos, e o remédio é oposto. Esperar resolve o de
 * minuto; contra o de dia, quatro tentativas com recuo são 28 segundos de sono
 * para dar exatamente o mesmo erro — e é provavelmente parte do "ele lê, passa
 * um tempo e volta para o erro" que o escritório relatou.
 */
export const ehCotaDiaria = (erro: any): boolean =>
  /per\s*day|perday|requests?_?per_?day|\bRPD\b/i.test(textoDoErro(erro));

/**
 * Cota ZERO — o modelo não tem faixa gratuita nenhuma.
 *
 * O Google escreve assim, no meio do corpo do 429:
 *
 *   Quota exceeded for metric: ...free_tier_input_token_count,
 *   limit: 0, model: gemini-2.5-pro
 *
 * `limit: 0` não é "você gastou a sua cota", é "não existe cota". Esperar não
 * resolve nunca, e amanhã também não: só faturamento ou outro modelo. Sem esta
 * checagem são 4 tentativas com recuo — perto de 30 segundos de espera — para
 * entregar exatamente o mesmo erro, e é parte do "ele lê, passa um tempo e
 * volta para o erro" que o escritório relatou por dias.
 */
export const ehCotaZerada = (erro: any): boolean => /limit:\s*0(?!\d)/i.test(textoDoErro(erro));

/**
 * Quanto esperar antes de repetir, na melhor fonte disponível.
 *
 * 1. o `retryDelay` que o próprio Google devolve no corpo;
 * 2. o cabeçalho `Retry-After`;
 * 3. o recuo exponencial, como último recurso.
 *
 * A busca é por REGEX no texto cru, e não por `JSON.parse` com caminho de
 * propriedades. O endpoint compatível com OpenAI pode devolver o corpo enxuto,
 * sem o `details[]` onde esse campo vive — e um `parse` que falha deixaria sem
 * nada. Regex sobrevive a qualquer aninhamento e é inofensiva quando o campo
 * não existe.
 */
export function esperaSugerida(erro: any, tentativa: number, baseMs: number): number {
  const doCorpo = /"retryDelay"\s*:\s*"?(\d+(?:\.\d+)?)s/i.exec(textoDoErro(erro));
  const doCabecalho = erro?.retryAfter && /^\d+$/.test(String(erro.retryAfter).trim())
    ? Number(erro.retryAfter) : null;

  const sugerido = doCorpo ? Number(doCorpo[1]) : doCabecalho;
  if (sugerido != null && sugerido > 0) {
    // Teto de 120s: um retryDelay de dez minutos honrado ao pé da letra
    // penduraria a requisição até alguém desistir da tela.
    return Math.min(sugerido * 1000, 120_000);
  }
  return baseMs * 2 ** tentativa;
}

export async function tentarComRecuo<T>(fn: () => Promise<T>, opts: OpcoesRepeticao = {}): Promise<T> {
  const tentativas = opts.tentativas ?? 3;
  const baseMs = opts.baseMs ?? 1500;
  // Cota diária e cota zero ficam de fora por padrão: nenhuma espera as
  // resolve, e insistir só adia o mesmo erro consumindo o tempo de quem está
  // esperando na tela.
  const deveRepetir = opts.deveRepetir
    ?? ((e: any) => ehLimite(e) && !ehCotaDiaria(e) && !ehCotaZerada(e));
  const dormir = opts.dormir ?? dormirDeVerdade;

  let ultimo: any;
  for (let i = 0; i < tentativas; i++) {
    try {
      return await fn();
    } catch (err) {
      ultimo = err;
      // Na última volta não adianta esperar: ninguém vai tentar depois.
      if (i === tentativas - 1 || !deveRepetir(err)) throw err;
      await dormir(esperaSugerida(err, i, baseMs));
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
