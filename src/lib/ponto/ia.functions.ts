import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const inputSchema = z.object({
  fotos: z.array(z.string().min(100)).min(1).max(4),
  mes: z.number().int().min(1).max(12),
  ano: z.number().int().min(2000).max(2100),
});

function fecharAberto(s: string): string {
  const pilha: string[] = [];
  let emStr = false, esc = false;
  for (const ch of s) {
    if (esc) { esc = false; continue; }
    if (ch === "\\") { esc = true; continue; }
    if (ch === '"') { emStr = !emStr; continue; }
    if (emStr) continue;
    if (ch === "{") pilha.push("}");
    else if (ch === "[") pilha.push("]");
    else if (ch === "}" || ch === "]") pilha.pop();
  }
  let out = s;
  if (emStr) out += '"';
  out = out.replace(/,\s*$/, "");
  return out + pilha.reverse().join("");
}
function repararJSON(s: string): any {
  for (let corte = s.length; corte > 1;) {
    const i = s.lastIndexOf("}", corte - 1);
    const k = s.lastIndexOf("]", corte - 1);
    const fim = Math.max(i, k);
    if (fim <= 0) break;
    try { return JSON.parse(fecharAberto(s.slice(0, fim + 1))); }
    catch { corte = fim; }
  }
  throw new Error("A resposta da leitura veio corrompida e não deu para recuperar. Tente ler de novo ou preencha manualmente.");
}

export const lerCartaoIA = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => inputSchema.parse(d))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("LOVABLE_API_KEY não configurado.");

    const prompt = `Você é o motor de leitura de um sistema de digitalização de cartões de ponto físicos brasileiros (escritório de contabilidade). Analise a(s) foto(s) do cartão e extraia as marcações.
REGRAS OBRIGATÓRIAS:
1. Leia LINHA POR LINHA, conferindo cada dia individualmente contra a imagem. NUNCA copie o padrão de um dia para outro — dias curtos aparecem em qualquer dia da semana.
2. Carimbo impresso pelo relógio = alta confiança. Anotação MANUSCRITA a caneta, rasura ou correção por cima = transcreva e adicione um motivo curto em "inc".
3. Cada dia tem até 3 pares [entrada,saída]: m (manhã), t (tarde), e (extra). Se existe entrada da tarde sem saída da tarde e a única marcação seguinte é uma saída solta, ela FECHA a tarde (turno contínuo) — só crie "e" quando houver ENTRADA de extra explícita no cartão.
4. Par incompleto (só uma ponta legível): mantenha com null na ponta faltante e explique em "inc".
5. NUNCA invente horário. Célula ilegível mesmo ampliando = null + motivo em "inc". Célula vazia = simplesmente omita.
6. Contexto do usuário: mês ${data.mes}, ano ${data.ano}. Valide o padrão semanal (sábados curtos, domingos vazios); se o cartão contradisser o mês/ano, registre em "obs".
7. Dias sem NENHUMA marcação: omita do objeto "dias".
Responda SOMENTE com JSON compacto em uma única linha, sem markdown, sem texto antes ou depois, neste formato:
{"funcionario":string|null,"mes":number|null,"ano":number|null,"dias":{"5":{"m":["08:01","12:02"],"t":["13:30",null],"inc":["saída da tarde manuscrita"]}},"obs":[string]}
Horários sempre "HH:MM". Omita chaves m/t/e sem nenhum valor. Motivos em "inc": máximo 5 palavras.`;

    const content: any[] = [{ type: "text", text: prompt }];
    for (const b64 of data.fotos) {
      content.push({
        type: "image_url",
        image_url: { url: `data:image/jpeg;base64,${b64}` },
      });
    }

    const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "google/gemini-3.1-pro-preview",
        messages: [{ role: "user", content }],
        max_tokens: 4000,
      }),
    });

    if (!resp.ok) {
      const t = await resp.text();
      if (resp.status === 429) throw new Error("Limite de leituras por minuto atingido. Aguarde um instante e tente de novo.");
      if (resp.status === 402) throw new Error("Créditos da IA esgotados no workspace. Adicione créditos para continuar.");
      throw new Error(`Erro na IA (${resp.status}): ${t.slice(0, 200)}`);
    }
    const raw = await resp.json();
    const text: string = raw?.choices?.[0]?.message?.content ?? "";
    const cortada = raw?.choices?.[0]?.finish_reason === "length";
    const clean = text.replace(/```json|```/g, "").trim();
    const i = clean.indexOf("{");
    if (i < 0) throw new Error("A leitura não retornou dados estruturados. Tente novamente ou preencha manualmente.");
    const j = clean.lastIndexOf("}");
    const bruto = clean.slice(i, j > i ? j + 1 : undefined);
    let dados: any, reparada = false;
    try { dados = JSON.parse(bruto); }
    catch { dados = repararJSON(bruto); reparada = true; }
    return { dados, cortada, reparada };
  });
