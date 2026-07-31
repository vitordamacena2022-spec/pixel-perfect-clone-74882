import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { temCapacidade, type Capacidade, type MapaCapacidades, type Papel } from "./capacidades";

export type { Papel } from "./capacidades";
export type MinhasPermissoes = {
  userId: string | null;
  adminGeral: boolean;
  modulos: Record<string, Papel>;
  capacidades: MapaCapacidades;
  loading: boolean;
};

const VAZIO: MinhasPermissoes = { userId: null, adminGeral: false, modulos: {}, capacidades: {}, loading: true };

export function usePermissoes(): MinhasPermissoes {
  const [state, setState] = useState<MinhasPermissoes>(VAZIO);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      const { data: s } = await supabase.auth.getUser();
      const uid = s.user?.id || null;
      if (!uid) { if (ativo) setState({ ...VAZIO, loading: false }); return; }
      const [{ data: perfil }, { data: perms }] = await Promise.all([
        supabase.from("perfis").select("*").eq("user_id", uid).maybeSingle(),
        supabase.from("permissoes").select("modulo, papel").eq("user_id", uid),
      ]);
      const modulos: Record<string, Papel> = {};
      for (const p of perms ?? []) modulos[p.modulo] = p.papel as Papel;
      const capacidades = ((perfil as any)?.capacidades ?? {}) as MapaCapacidades;
      if (ativo) setState({ userId: uid, adminGeral: !!(perfil as any)?.admin_geral, modulos, capacidades, loading: false });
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

/** Checagem por ação fina (usa override do usuário ou o padrão do papel no RH). */
export function pode(p: MinhasPermissoes, cap: Capacidade) {
  return temCapacidade({ adminGeral: p.adminGeral, papel: p.modulos["rh"], capacidades: p.capacidades }, cap);
}
