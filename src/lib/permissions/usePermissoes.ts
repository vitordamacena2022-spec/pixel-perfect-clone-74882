import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Papel = "admin_setor" | "editor" | "leitor";
export type MinhasPermissoes = {
  userId: string | null;
  adminGeral: boolean;
  modulos: Record<string, Papel>;
  loading: boolean;
};

const VAZIO: MinhasPermissoes = { userId: null, adminGeral: false, modulos: {}, loading: true };

export function usePermissoes(): MinhasPermissoes {
  const [state, setState] = useState<MinhasPermissoes>(VAZIO);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      const { data: s } = await supabase.auth.getUser();
      const uid = s.user?.id || null;
      if (!uid) { if (ativo) setState({ ...VAZIO, loading: false }); return; }
      const [{ data: perfil }, { data: perms }] = await Promise.all([
        supabase.from("perfis").select("admin_geral").eq("user_id", uid).maybeSingle(),
        supabase.from("permissoes").select("modulo, papel").eq("user_id", uid),
      ]);
      const modulos: Record<string, Papel> = {};
      for (const p of perms ?? []) modulos[p.modulo] = p.papel as Papel;
      if (ativo) setState({ userId: uid, adminGeral: !!perfil?.admin_geral, modulos, loading: false });
    }
    void carregar();
    const { data: sub } = supabase.auth.onAuthStateChange(() => { void carregar(); });
    return () => { ativo = false; sub.subscription.unsubscribe(); };
  }, []);

  return state;
}

export function podeVer(p: MinhasPermissoes, modulo: string) {
  return p.adminGeral || !!p.modulos[modulo];
}
export function podeEditar(p: MinhasPermissoes, modulo: string) {
  if (p.adminGeral) return true;
  const r = p.modulos[modulo];
  return r === "editor" || r === "admin_setor";
}
export function podeExcluir(p: MinhasPermissoes, modulo: string) {
  if (p.adminGeral) return true;
  return p.modulos[modulo] === "admin_setor";
}
