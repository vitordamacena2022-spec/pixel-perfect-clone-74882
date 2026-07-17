import { createClient } from "@supabase/supabase-js";
import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";

function supabaseForUser(ctx: ToolContext) {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export default defineTool({
  name: "list_fichas",
  title: "Listar fichas de ponto",
  description: "Lista fichas de ponto opcionalmente filtradas por empresa, mês e ano.",
  inputSchema: {
    empresa_id: z.string().uuid().optional(),
    mes: z.number().int().min(1).max(12).optional(),
    ano: z.number().int().min(2000).max(2100).optional(),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ empresa_id, mes, ano }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Não autenticado." }], isError: true };
    let q = supabaseForUser(ctx)
      .from("fichas")
      .select("id, empresa_id, funcionario_nome, setor, mes, ano, status, totais, fechada_em")
      .order("ano", { ascending: false })
      .order("mes", { ascending: false });
    if (empresa_id) q = q.eq("empresa_id", empresa_id);
    if (mes) q = q.eq("mes", mes);
    if (ano) q = q.eq("ano", ano);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: { fichas: data },
    };
  },
});
