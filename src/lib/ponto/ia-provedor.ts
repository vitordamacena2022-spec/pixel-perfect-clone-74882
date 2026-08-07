/*
 * Quem lê o cartão, e por onde.
 *
 * Arquivo separado do `ia.functions.ts` de propósito: aquele importa o
 * middleware de sessão pelo atalho `@/`, que o vitest não resolve. Misturar as
 * duas coisas deixaria esta escolha — a de qual conta paga a leitura — sem
 * teste nenhum. Mesmo motivo do par `filtros.ts` / `filtros.repo.ts`.
 *
 * O padrão passou a ser o Google AI Studio direto, no endpoint compatível com
 * OpenAI, com o MESMO modelo que já lia os cartões pelo gateway do Lovable.
 * Manter o modelo é deliberado: trocar de provedor e de modelo ao mesmo tempo
 * reabriria a pergunta "será que agora lê pior?" sem ninguém saber responder.
 * Aqui só muda o endereço e de quem é a conta.
 *
 * `IA_BASE_URL` e `IA_MODEL` existem para trocar de provedor sem mexer em
 * código, desde que ele fale o formato da OpenAI — vale para OpenRouter e para
 * a própria OpenAI. Claude NÃO entra por aqui: a API dele tem outro formato de
 * requisição, e fingir que basta trocar a URL daria erro só na hora de ler um
 * cartão de verdade.
 */

export const IA_PADRAO = {
  base: "https://generativelanguage.googleapis.com/v1beta/openai",
  model: "gemini-2.5-pro",
};

export const IA_LOVABLE = {
  base: "https://ai.gateway.lovable.dev/v1",
  model: "google/gemini-2.5-pro",
};

export type ProvedorIA = {
  apiKey: string;
  base: string;
  model: string;
  /** Ainda gastando crédito do Lovable. A mensagem de cobrança muda por isto. */
  legado: boolean;
};

export function provedorIA(env: Record<string, string | undefined>): ProvedorIA | null {
  const chave = env.IA_API_KEY;
  if (chave) {
    return {
      apiKey: chave,
      // Barra sobrando geraria `//chat/completions`, que alguns gateways
      // recusam com 404 — erro caro de diagnosticar por ser invisível.
      base: (env.IA_BASE_URL || IA_PADRAO.base).replace(/\/+$/, ""),
      model: env.IA_MODEL || IA_PADRAO.model,
      legado: false,
    };
  }
  /*
   * Ponte para o intervalo entre publicar a troca e cadastrar a chave nova.
   * Sem ela, a leitura de cartão pararia no meio do expediente de alguém.
   */
  const antiga = env.LOVABLE_API_KEY;
  if (antiga) return { apiKey: antiga, ...IA_LOVABLE, legado: true };
  return null;
}
