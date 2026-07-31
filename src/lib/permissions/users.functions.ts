import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { MapaCapacidades } from "./capacidades";

export type Papel = "admin_setor" | "editor" | "leitor";
export type UsuarioAdmin = {
  user_id: string;
  email: string;
  nome: string;
  admin_geral: boolean;
  permissoes: Record<string, Papel>;
  capacidades: MapaCapacidades;
  created_at: string | null;
};

async function ensureAdminGeral(supabase: any, userId: string) {
  const { data, error } = await supabase.from("perfis").select("admin_geral").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.admin_geral) throw new Error("Apenas o administrador geral pode gerenciar usuários.");
}

export const listarUsuarios = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<UsuarioAdmin[]> => {
    await ensureAdminGeral(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: perfis, error: e1 } = await supabaseAdmin.from("perfis").select("*");
    if (e1) throw new Error(e1.message);
    const { data: perms, error: e2 } = await supabaseAdmin.from("permissoes").select("user_id, modulo, papel");
    if (e2) throw new Error(e2.message);
    const { data: users, error: e3 } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (e3) throw new Error(e3.message);

    const emailMap = new Map<string, { email: string; created_at: string | null }>();
    for (const u of users.users) emailMap.set(u.id, { email: u.email ?? "", created_at: u.created_at ?? null });

    return (perfis ?? []).map((p: any) => {
      const info = emailMap.get(p.user_id) || { email: "", created_at: p.created_at };
      const permMap: Record<string, Papel> = {};
      for (const pr of perms ?? []) if (pr.user_id === p.user_id) permMap[pr.modulo] = pr.papel as Papel;
      return {
        user_id: p.user_id,
        email: info.email,
        nome: p.nome || "",
        admin_geral: !!p.admin_geral,
        permissoes: permMap,
        capacidades: (p.capacidades ?? {}) as MapaCapacidades,
        created_at: info.created_at,
      };
    });
  });

export const criarUsuario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => {
    const d = data as any;
    if (!d?.email || !d?.senha) throw new Error("E-mail e senha são obrigatórios.");
    if (String(d.senha).length < 8) throw new Error("A senha deve ter pelo menos 8 caracteres.");
    return {
      email: String(d.email).trim().toLowerCase(),
      senha: String(d.senha),
      nome: String(d.nome ?? "").trim(),
      admin_geral: !!d.admin_geral,
      permissoes: (d.permissoes ?? {}) as Record<string, Papel>,
      capacidades: (d.capacidades ?? {}) as MapaCapacidades,
    };
  })
  .handler(async ({ context, data }) => {
    await ensureAdminGeral(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.senha,
      email_confirm: true,
      user_metadata: { nome: data.nome },
    });
    if (error || !created.user) throw new Error(error?.message || "Falha ao criar usuário.");
    const uid = created.user.id;
    // Trigger cria o perfil; garantimos nome/admin_geral corretos
    await supabaseAdmin.from("perfis").upsert({ user_id: uid, nome: data.nome || data.email.split("@")[0], admin_geral: data.admin_geral, capacidades: data.capacidades } as any);
    const perms = Object.entries(data.permissoes).filter(([, papel]) => !!papel).map(([modulo, papel]) => ({ user_id: uid, modulo, papel }));
    if (perms.length) await supabaseAdmin.from("permissoes").upsert(perms);
    return { user_id: uid };
  });

export const atualizarUsuario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => {
    const d = data as any;
    if (!d?.user_id) throw new Error("user_id obrigatório.");
    return {
      user_id: String(d.user_id),
      nome: d.nome != null ? String(d.nome) : undefined,
      admin_geral: typeof d.admin_geral === "boolean" ? d.admin_geral : undefined,
      permissoes: d.permissoes as Record<string, Papel | ""> | undefined,
      capacidades: d.capacidades ? (d.capacidades as MapaCapacidades) : undefined,
      senha: d.senha ? String(d.senha) : undefined,
    };
  })
  .handler(async ({ context, data }) => {
    await ensureAdminGeral(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (data.nome !== undefined || data.admin_geral !== undefined || data.capacidades !== undefined) {
      const patch: any = {};
      if (data.nome !== undefined) patch.nome = data.nome;
      if (data.admin_geral !== undefined) patch.admin_geral = data.admin_geral;
      if (data.capacidades !== undefined) patch.capacidades = data.capacidades;
      await supabaseAdmin.from("perfis").update(patch).eq("user_id", data.user_id);
    }
    if (data.senha) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(data.user_id, { password: data.senha });
      if (error) throw new Error(error.message);
    }
    if (data.permissoes) {
      for (const [modulo, papel] of Object.entries(data.permissoes)) {
        if (!papel) {
          await supabaseAdmin.from("permissoes").delete().eq("user_id", data.user_id).eq("modulo", modulo);
        } else {
          await supabaseAdmin.from("permissoes").upsert({ user_id: data.user_id, modulo, papel }, { onConflict: "user_id,modulo" });
        }
      }
    }
    return { ok: true };
  });

export const removerUsuario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => {
    const d = data as any;
    if (!d?.user_id) throw new Error("user_id obrigatório.");
    return { user_id: String(d.user_id) };
  })
  .handler(async ({ context, data }) => {
    await ensureAdminGeral(context.supabase, context.userId);
    if (data.user_id === context.userId) throw new Error("Você não pode remover a si mesmo.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.user_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
