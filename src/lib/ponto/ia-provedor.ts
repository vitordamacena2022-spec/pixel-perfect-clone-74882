/*
 * Quem lê o cartão, e por onde.
 *
 * Arquivo separado do `ia.functions.ts` de propósito: aquele importa o
 * middleware de sessão pelo atalho `@/`, que o vitest não resolve. Misturar as
 * duas coisas deixaria esta escolha — a de qual conta paga a leitura — sem
 * teste nenhum. Mesmo motivo do par `filtros.ts` / `filtros.repo.ts`.
 *
 * O padrão passou a ser o Google AI Studio direto, no endpoint compatível com
 * OpenAI.
 *
 * O modelo padrão é FLASH, e não Pro, porque o Pro não roda sem faturamento.
 * Isso não é preferência — é o que o Google respondeu, palavra por palavra,
 * depois de o escritório passar dias sem conseguir ler um cartão:
 *
 *   Quota exceeded for metric: generate_content_free_tier_input_token_count,
 *   limit: 0, model: gemini-2.5-pro
 *
 * `limit: 0`. Não é cota gasta, é cota inexistente: na faixa gratuita o Pro não
 * aceita NENHUM token. Por isso espaçar as leituras não adiantou, reduzir de 5
 * para 3 não adiantou, e as ~18 leituras/dia do escritório eram irrelevantes —
 * qualquer número acima de zero já estoura.
 *
 * O Flash tem faixa gratuita de verdade e lê documento fotografado bem. Lê um
 * pouco pior que o Pro em foto ruim ou letra torta, e isso é perda real; a
 * conciliação por maioria entre as 3 leituras existe justamente para segurar
 * esse tipo de erro, e a tela continua exigindo conferência contra a foto.
 *
 * Quem ativar o faturamento no Google volta ao Pro sem tocar em código:
 *   IA_MODEL="gemini-2.5-pro"
 *
 * `IA_BASE_URL` e `IA_MODEL` existem para trocar de provedor sem mexer em
 * código, desde que ele fale o formato da OpenAI — vale para OpenRouter e para
 * a própria OpenAI. Claude NÃO entra por aqui: a API dele tem outro formato de
 * requisição, e fingir que basta trocar a URL daria erro só na hora de ler um
 * cartão de verdade.
 */

export const IA_PADRAO = {
  base: "https://generativelanguage.googleapis.com/v1beta/openai",
  model: "gemini-2.5-flash",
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
  /*
   * `trim` porque a chave é COLADA à mão num painel, e um espaço ou uma quebra
   * de linha invisível no fim vira `Authorization: Bearer <chave>\n` — que o
   * Google recusa com 401 sem dizer o motivo. A mesma chave funciona quando vai
   * na URL, porque ali o navegador limpa sozinho; o resultado é um erro que
   * parece "chave errada" enquanto a chave está certa.
   */
  const chave = env.IA_API_KEY?.trim();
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
  const antiga = env.LOVABLE_API_KEY?.trim();
  if (antiga) return { apiKey: antiga, ...IA_LOVABLE, legado: true };
  return null;
}
