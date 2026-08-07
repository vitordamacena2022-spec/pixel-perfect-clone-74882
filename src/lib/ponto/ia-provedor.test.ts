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

  it("com IA_API_KEY, vai para o Google AI Studio com o mesmo modelo de antes", () => {
    const p = provedorIA({ IA_API_KEY: "k" })!;
    expect(p.base).toBe(IA_PADRAO.base);
    expect(p.model).toBe("gemini-2.5-pro");
    expect(p.legado).toBe(false);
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
