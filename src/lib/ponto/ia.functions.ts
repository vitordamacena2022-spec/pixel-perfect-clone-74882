import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { provedorIA, type ProvedorIA } from "./ia-provedor";
import { comLimite, tentarComRecuo } from "./ia-fila";

const inputSchema = z.object({
  fotos: z.array(z.string().min(100)).min(1).max(6),
  mes: z.number().int().min(1).max(12),
  ano: z.number().int().min(2000).max(2100),
});

/* --------- reparo de JSON --------- */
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
  return null;
}

/* --------- prompt --------- */
function montarPrompt(mes: number, ano: number) {
  return `Você é o motor de OCR de um sistema profissional de cartões de ponto físicos brasileiros. As fotos vêm de várias empresas, com qualidade irregular (baixa luz, foto torta, dedo, papel amassado). Sua tarefa é extrair TODAS as marcações do cartão, do dia 1 ao último dia do mês.

CONTEXTO OBRIGATÓRIO:
- Mês de referência: ${mes}, ano: ${ano}.
- Podem vir múltiplas fotos do MESMO cartão (frente e verso, 1ª e 2ª quinzena, ou zooms de partes). Junte todas as marcações num único mês. NUNCA descarte a metade que aparece só em uma foto.
- Antes de responder, faça uma varredura linha a linha do dia 1 até o último dia do mês; se um dia aparecer em qualquer uma das fotos, ele TEM que ser considerado.

REGRAS:
1. Cada dia tem até 3 pares [entrada,saida]: m (manhã), t (tarde), e (extra/noite).
2. Carimbo de relógio = alta confiança. Anotação MANUSCRITA, rasura, correção por cima, borrão ou horário duvidoso: transcreva o melhor palpite E adicione motivo curto (≤5 palavras) em "inc".
3. NUNCA invente horário. Célula que existe mas está ilegível mesmo ampliando: use null naquela ponta e explique em "inc".
4. Dia SEM NENHUMA marcação (linha vazia, sem carimbo, sem manuscrito): OMITA do objeto "dias". NÃO invente falta, folga, DSR, "00:00" nem nada.
5. Dia RISCADO, TARJADO ou com "X" cruzando toda a linha: NÃO preencha horários. Retorne o dia com { "strike": true, "inc": ["dia riscado — conferir"] } e nada mais.
6. Par incompleto (só uma ponta legível): preencha a ponta lida e null na outra + "inc".
7. Se existe entrada da tarde sem saída da tarde e a próxima marcação é uma saída solta, ela FECHA a tarde (turno contínuo). Só crie "e" quando houver ENTRADA de extra explícita.
8. Valide contra o calendário: sábados costumam ser curtos, domingos costumam vazios. Se o cartão contradisser o mês/ano informados, registre em "obs".
9. Trabalhe do dia 1 ao último dia do mês (28/29/30/31). Não pare no meio.

FORMATO — responda SOMENTE com JSON compacto em uma única linha, sem markdown, sem texto antes ou depois:
{"funcionario":string|null,"mes":number|null,"ano":number|null,"dias":{"5":{"m":["08:01","12:02"],"t":["13:30",null],"e":["18:00","20:00"],"strike":false,"inc":["saída manuscrita"]}},"obs":[string]}

Horários sempre "HH:MM". Omita chaves m/t/e sem valor. "strike" só quando o dia estiver riscado.`;
}

/* --------- 1 leitura --------- */
async function umaLeitura(ia: ProvedorIA, prompt: string, fotos: string[]) {
  const content: any[] = [{ type: "text", text: prompt }];
  for (const b64 of fotos) {
    content.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${b64}` } });
  }
  const resp = await fetch(`${ia.base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${ia.apiKey}` },
    body: JSON.stringify({
      model: ia.model,
      messages: [{ role: "user", content }],
      max_tokens: 8000,
      temperature: 0.1,
    }),
  });
  if (!resp.ok) {
    const t = await resp.text();
    /*
     * O corpo vai num campo próprio, e com folga.
     *
     * Em 300 caracteres a resposta do Google chega cortada no meio da frase —
     * literalmente "Quota exceeded for metr". A parte que importa vem DEPOIS
     * do texto genérico e dos dois links: é a linha `limit: 0, model: ...`,
     * que diz qual métrica estourou e em qual modelo. Sem ela, todo 429 parece
     * o mesmo 429, e o conserto vira adivinhação — foi exatamente o que
     * aconteceu por três rodadas.
     */
    const err: any = new Error(`ia_${resp.status}`);
    err.status = resp.status;
    err.corpo = t.slice(0, 2000);
    err.retryAfter = resp.headers.get("retry-after");
    console.warn("[ia] recusa", resp.status, err.corpo.slice(0, 600));
    throw err;
  }
  const raw = await resp.json();
  const text: string = raw?.choices?.[0]?.message?.content ?? "";
  const cortada = raw?.choices?.[0]?.finish_reason === "length";
  const clean = text.replace(/```json|```/g, "").trim();
  const i = clean.indexOf("{");
  if (i < 0) return { dados: null, cortada, reparada: false };
  const j = clean.lastIndexOf("}");
  const bruto = clean.slice(i, j > i ? j + 1 : undefined);
  try { return { dados: JSON.parse(bruto), cortada, reparada: false }; }
  catch {
    const rep = repararJSON(bruto);
    return { dados: rep, cortada, reparada: rep != null };
  }
}

/* --------- reconciliação --------- */
type Par = [string | null, string | null];
type DiaVoto = { m?: Par; t?: Par; e?: Par; strike?: boolean; inc?: string[] };

function normPar(p: any): Par | undefined {
  if (!Array.isArray(p) || p.length === 0) return undefined;
  const a = typeof p[0] === "string" && p[0].trim() ? p[0].trim() : null;
  const b = typeof p[1] === "string" && p[1].trim() ? p[1].trim() : null;
  if (a == null && b == null) return undefined;
  return [a, b];
}
function parKey(p: Par | undefined): string {
  if (!p) return "∅";
  return `${p[0] ?? "?"}|${p[1] ?? "?"}`;
}
function moda<T>(arr: T[], keyOf: (x: T) => string): { winner: T | null; top: number; total: number; unanime: boolean } {
  const total = arr.length;
  if (!total) return { winner: null, top: 0, total: 0, unanime: false };
  const cnt = new Map<string, { c: number; v: T }>();
  for (const x of arr) {
    const k = keyOf(x);
    const e = cnt.get(k);
    if (e) e.c++; else cnt.set(k, { c: 1, v: x });
  }
  let best = { c: 0, v: arr[0] };
  for (const e of cnt.values()) if (e.c > best.c) best = e;
  return { winner: best.v, top: best.c, total, unanime: best.c === total };
}

function reconciliar(leituras: any[], mes: number, ano: number, esperadas: number) {
  const validas = leituras.filter((l) => l && typeof l === "object");
  if (!validas.length) throw new Error("Nenhuma leitura retornou dados. Tente novamente ou preencha manualmente.");
  const N = validas.length;
  const CONFIRMA = Math.ceil(N / 2); // maioria simples

  // funcionario / mes / ano por moda
  const funcs = validas.map((v) => (typeof v.funcionario === "string" ? v.funcionario.trim() : "")).filter(Boolean);
  const funcMode = moda(funcs, (s) => s.toLowerCase());
  const mesLidos = validas.map((v) => (Number.isInteger(v.mes) ? v.mes : null)).filter((x) => x != null) as number[];
  const anoLidos = validas.map((v) => (Number.isInteger(v.ano) ? v.ano : null)).filter((x) => x != null) as number[];
  const mesMode = moda(mesLidos, (n) => String(n));
  const anoMode = moda(anoLidos, (n) => String(n));

  // conjunto de dias com voto
  const diasSet = new Set<number>();
  for (const v of validas) {
    if (v.dias && typeof v.dias === "object") {
      for (const k of Object.keys(v.dias)) {
        const d = +k;
        if (Number.isInteger(d) && d >= 1 && d <= 31) diasSet.add(d);
      }
    }
  }

  const dias: Record<string, any> = {};
  const divergencias: string[] = [];

  for (const d of Array.from(diasSet).sort((a, b) => a - b)) {
    const votos: DiaVoto[] = validas.map((v) => (v.dias?.[d] ?? v.dias?.[String(d)] ?? null)).map((x) => x || null) as any;
    const presenca = votos.filter(Boolean).length;
    const ausencia = N - presenca;
    // maioria diz vazio → omite
    if (ausencia >= CONFIRMA && presenca < CONFIRMA) continue;

    // strike
    const strikes = votos.filter((v: any) => v && v.strike === true).length;
    if (strikes >= CONFIRMA) {
      dias[d] = { inc: ["dia riscado/rasurado — não contar, conferir"] };
      continue;
    }

    const incAll = new Set<string>();
    votos.forEach((v: any) => Array.isArray(v?.inc) && v.inc.forEach((s: string) => typeof s === "string" && incAll.add(s.trim())));

    const dia: any = {};
    for (const slot of ["m", "t", "e"] as const) {
      const pares = votos.map((v: any) => normPar(v?.[slot]));
      // se maioria não marcou esse slot, omite
      const semSlot = pares.filter((p) => !p).length;
      if (semSlot >= CONFIRMA) continue;
      const m = moda(pares, parKey);
      if (m.winner) {
        dia[slot] = m.winner;
        if (!m.unanime) {
          incAll.add(`divergência entre leituras (${slot})`);
          divergencias.push(`dia ${d} — ${slot}`);
        }
      }
    }
    if (strikes > 0 && strikes < CONFIRMA) incAll.add("possível risco/rasura — conferir");
    if (Object.keys(dia).length === 0 && incAll.size === 0) continue;
    if (incAll.size) dia.inc = Array.from(incAll);
    dias[d] = dia;
  }

  const obsSet = new Set<string>();
  validas.forEach((v) => Array.isArray(v.obs) && v.obs.forEach((s: any) => typeof s === "string" && obsSet.add(s.trim())));
  // O "5" estava fixo aqui. Com a quantidade configurável, o aviso passaria a
  // mentir — diria "3 de 5" quando 3 é o total pedido, e mandaria a pessoa
  // procurar uma falha que não existe.
  if (N < esperadas) obsSet.add(`Apenas ${N} de ${esperadas} leituras retornaram — confira dias com poucas confirmações.`);
  if (divergencias.length) obsSet.add(`${divergencias.length} divergência(s) entre leituras — marcadas para conferência.`);

  const dados = {
    funcionario: funcMode.winner || null,
    mes: mesMode.winner ?? null,
    ano: anoMode.winner ?? null,
    dias,
    obs: Array.from(obsSet),
  };
  if (dados.mes && dados.mes !== mes) obsSet.add(`Mês lido (${dados.mes}) diferente do selecionado (${mes}).`);
  if (dados.ano && dados.ano !== ano) obsSet.add(`Ano lido (${dados.ano}) diferente do selecionado (${ano}).`);
  dados.obs = Array.from(obsSet);
  return { dados, leiturasOk: N };
}

/* --------- server fn --------- */
// Exige sessão, como já fazem as funções de gestão de usuários. Sem isto a rota
// aceita requisição anônima e qualquer um consome a LOVABLE_API_KEY do workspace
// — que é crédito pago. Todas as telas que chamam esta função já são atrás de
// login, então nada no fluxo do app muda.
export const lerCartaoIA = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => inputSchema.parse(d))
  .handler(async ({ data }) => {
    const ia = provedorIA(process.env);
    if (!ia) {
      throw new Error(
        "IA_API_KEY não configurada. Crie a chave no Google AI Studio "
        + "(aistudio.google.com/apikey) e cadastre como secret do Worker.",
      );
    }
    const prompt = montarPrompt(data.mes, data.ano);

    /*
     * Quantas leituras, e com que folga entre elas.
     *
     * Eram 5 saindo TODAS de uma vez. O gateway do Lovable aguentava a rajada;
     * o Google recusou, e o escritório via "limite atingido" sem ter usado
     * nada. Espacei para 2 de cada vez com recuo, e ainda recusou. Baixei para
     * 3, uma de cada vez, e AINDA recusou.
     *
     * ⚠️ A conclusão que eu tirei disso ficou escrita aqui por duas rodadas, e
     * estava ERRADA: "a cota gratuita não comporta cinco leituras da mesma foto
     * nem espaçadas". Não era quantidade nenhuma. Quando o corpo do erro
     * finalmente chegou inteiro à tela, ele dizia:
     *
     *   limit: 0, model: gemini-2.5-pro
     *
     * O Pro não tem faixa gratuita — zero tokens. UMA leitura já estourava, e o
     * escritório fazia ~18 por dia. Nenhum ajuste de quantidade ou de espera
     * podia resolver, e cada tentativa reforçava a teoria errada porque o
     * sintoma não mudava. O padrão virou Flash, em `ia-provedor.ts`.
     *
     * Fica o registro do método, que custou dias: enquanto a resposta do
     * provedor não chega inteira em quem opera, ajustar número é adivinhação.
     * Medir o comportamento não substitui ler o que o outro lado respondeu.
     *
     * Os 3 ficaram, e não por causa de cota: 3 ainda dá maioria — a conciliação
     * precisa de 2 de 3 concordando — e não faz rajada. Quem ativar faturamento
     * põe `IA_LEITURAS=5` e `IA_SIMULTANEAS=2` e volta ao que era.
     *
     * Uma leitura mais lenta e um pouco menos redundante é melhor que uma que
     * não acontece. Mas não é de graça, e quem opera precisa saber disso.
     */
    const N = Math.max(1, Math.min(9, +(process.env.IA_LEITURAS || "") || 3));
    const simultaneas = Math.max(1, Math.min(N, +(process.env.IA_SIMULTANEAS || "") || 1));
    const results = await comLimite(
      Array.from({ length: N }, () => () =>
        tentarComRecuo(() => umaLeitura(ia, prompt, data.fotos), { tentativas: 4, baseMs: 4000 })),
      simultaneas,
    );

    let cortada = false, reparada = false;
    const leituras: any[] = [];
    let rateLimited = false, semCredito = false, ultimoErro = "", ultimoCorpo = "";
    for (const r of results) {
      if (r.ok) {
        if (r.valor.cortada) cortada = true;
        if (r.valor.reparada) reparada = true;
        if (r.valor.dados) leituras.push(r.valor.dados);
      } else {
        const msg = String(r.erro?.message || r.erro || "");
        if (r.erro?.status === 429) rateLimited = true;
        else if (r.erro?.status === 402) semCredito = true;
        ultimoErro = msg;
        // O corpo é o que diz QUAL cota estourou, e em qual modelo. Sem ele na
        // mão de quem opera, todo conserto continua sendo palpite.
        if (r.erro?.corpo) ultimoCorpo = String(r.erro.corpo);
      }
    }
    if (!leituras.length) {
      // O texto dizia "créditos do workspace", que era vocabulário do Lovable.
      // Agora a conta é sua, e a pessoa precisa saber ONDE olhar.
      if (semCredito) {
        throw new Error(
          ia.legado
            ? "Créditos da IA esgotados no workspace do Lovable."
            : "A conta da IA recusou por cobrança. Confira o faturamento no Google AI Studio.",
        );
      }
      // Chegar aqui significa que já espaçamos e já repetimos com recuo, e o
      // provedor continuou recusando. Aguardar de novo não é o conselho útil:
      // na faixa gratuita do Gemini 2.5 Pro a cota por minuto é baixa para
      // cinco leituras da mesma foto, e ela não muda por esperar.
      if (rateLimited) {
        throw new Error(
          ia.legado
            ? "Limite de leituras por minuto atingido. Aguarde e tente de novo."
            /*
             * O texto do provedor vai junto, e isso não é detalhe.
             *
             * O corpo do 429 do Google diz QUAL cota estourou — requisições por
             * minuto, tokens por minuto, requisições por dia. São problemas
             * diferentes com saídas diferentes: reduzir leituras resolve uma,
             * espaçar resolve outra, comprimir a foto resolve a terceira.
             *
             * Sem esse texto na tela, cada tentativa de conserto é palpite. O
             * corpo já era capturado em `umaLeitura` e morria aqui.
             */
            : `O Google recusou por limite no modelo ${ia.model}. Se a resposta abaixo `
              + `disser "limit: 0", esse modelo não tem faixa gratuita: trocar de modelo `
              + `(IA_MODEL) é a saída, e reduzir leituras não resolve. Resposta do `
              + `provedor: ${(ultimoCorpo || ultimoErro).slice(0, 900)}`,
        );
      }
      /*
       * O corpo do provedor vai junto em QUALQUER recusa, não só nas de cota.
       *
       * Esta linha mostrava só `ia_401`, e o motivo — que o Google mandava
       * escrito no corpo — morria aqui. O escritório passou duas mensagens
       * achando que era chave errada, e só descobrimos abrindo a URL no
       * navegador para ler o que o Google já vinha dizendo o tempo todo.
       *
       * A regra vale para os dois ramos: se o provedor explicou, quem opera lê.
       */
      if (ultimoErro || ultimoCorpo) {
        throw new Error(
          `A IA recusou a leitura (${ultimoErro || "sem código"}).`
          + (ultimoCorpo ? ` Resposta do provedor: ${ultimoCorpo.slice(0, 900)}` : ""),
        );
      }
      throw new Error("A IA não retornou dados. Tente novamente.");
    }

    const { dados, leiturasOk } = reconciliar(leituras, data.mes, data.ano, N);
    return { dados, cortada, reparada, leiturasOk, leiturasTotal: N };
  });
