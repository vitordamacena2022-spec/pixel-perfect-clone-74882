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
  name: "list_funcionarios",
  title: "Listar funcionários",
  description: "Lista funcionários de uma empresa pelo ID da empresa.",
  inputSchema: { empresa_id: z.string().uuid().describe("UUID da empresa.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ empresa_id }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Não autenticado." }], isError: true };
    const { data, error } = await supabaseForUser(ctx)
      .from("funcionarios")
      .select("id, nome, j_sem, j_sex, j_sab, salario")
      .eq("empresa_id", empresa_id)
      .order("nome");
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data) }],
      structuredContent: { funcionarios: data },
    };
  },
});
