import { describe, it, expect } from "vitest";
import { provedorIA, IA_PADRAO, IA_LOVABLE } from "./ia-provedor";

/*
 * Qual IA lê o cartão, e de quem é a conta.
 *
 * A ponte para o gateway do Lovable é o ponto delicado: ela existe só para o
 * intervalo entre publicar a troca e cadastrar a chave nova. Sem ela, a leitura
 * de cartão pararia no meio do expediente de alguém. Com ela mal feita, o
 * sistema seguiria gastando crédito do Lovable sem ninguém perceber — que é o
 * oposto de sair de lá.
 *
 * Por isso `legado` é um campo de verdade e não um detalhe: a mensagem de erro
 * de cobrança precisa apontar para a conta certa.
 */
describe("provedorIA", () => {
  it("sem chave nenhuma, não inventa provedor", () => {
    expect(provedorIA({})).toBeNull();
  });

  it("com IA_API_KEY, vai para o Google AI Studio", () => {
    const p = provedorIA({ IA_API_KEY: "k" })!;
    expect(p.base).toBe(IA_PADRAO.base);
    expect(p.legado).toBe(false);
  });

  it("o modelo padrão NÃO é o Pro, que não roda sem faturamento", () => {
    /*
     * O Google respondeu, textualmente:
     *   "limit: 0, model: gemini-2.5-pro"
     * Zero, não "esgotado". Na faixa gratuita o Pro não aceita um token sequer,
     * então o padrão apontado para ele deixava o escritório sem ler cartão
     * nenhum — e nenhum ajuste de quantidade ou de espera mudava isso.
     *
     * Este teste existe para que voltar o padrão para o Pro seja uma decisão
     * consciente, e não um "parece melhor" que quebra a leitura de novo.
     */
    expect(provedorIA({ IA_API_KEY: "k" })!.model).toBe("gemini-2.5-flash");
  });

  it("quem paga volta ao Pro sem tocar em código", () => {
    expect(provedorIA({ IA_API_KEY: "k", IA_MODEL: "gemini-2.5-pro" })!.model).toBe("gemini-2.5-pro");
  });

  it("espaço e quebra de linha coladas junto com a chave não viram 401", () => {
    /*
     * A chave é colada à mão num painel. Um "\n" no fim vira
     * `Authorization: Bearer <chave>\n`, que o Google recusa com 401 sem dizer
     * o motivo — enquanto a MESMA chave funciona na URL, porque ali o navegador
     * limpa sozinho. O resultado é um erro que acusa a chave estando ela certa.
     */
    expect(provedorIA({ IA_API_KEY: "  k\n" })!.apiKey).toBe("k");
    expect(provedorIA({ LOVABLE_API_KEY: " velha \n" })!.apiKey).toBe("velha");
  });

  it("chave só com espaços conta como ausente", () => {
    expect(provedorIA({ IA_API_KEY: "   " })).toBeNull();
  });

  it("a chave nova tem precedência sobre a do Lovable", () => {
    const p = provedorIA({ IA_API_KEY: "nova", LOVABLE_API_KEY: "velha" })!;
    expect(p.apiKey).toBe("nova");
    expect(p.legado).toBe(false);
  });

  it("só com LOVABLE_API_KEY, mantém o caminho antigo funcionando", () => {
    const p = provedorIA({ LOVABLE_API_KEY: "velha" })!;
    expect(p.base).toBe(IA_LOVABLE.base);
    expect(p.model).toBe(IA_LOVABLE.model);
    expect(p.legado).toBe(true);
  });

  it("dá para apontar para outro provedor de formato OpenAI sem tocar em código", () => {
    const p = provedorIA({
      IA_API_KEY: "k",
      IA_BASE_URL: "https://openrouter.ai/api/v1",
      IA_MODEL: "google/gemini-2.5-pro",
    })!;
    expect(p.base).toBe("https://openrouter.ai/api/v1");
    expect(p.model).toBe("google/gemini-2.5-pro");
  });

  it("barra sobrando no fim da URL não vira barra dupla", () => {
    // `${base}/chat/completions` com base terminada em "/" gera "//chat", que
    // alguns gateways recusam com 404 — erro caro de diagnosticar.
    expect(provedorIA({ IA_API_KEY: "k", IA_BASE_URL: "https://x.dev/v1/" })!.base).toBe("https://x.dev/v1");
  });
});
