import { supabase } from "@/integrations/supabase/client";
import { filtroDaLinha, normalizarPasta, type FiltroArquivos } from "./filtros";

/*
 * Ida e volta dos filtros salvos com o banco. As regras estão em `filtros.ts`.
 */

/**
 * Lê os filtros que este usuário enxerga.
 *
 * Não há filtro de módulo aqui de propósito: a RLS já recorta por painel, e
 * repetir a regra na tela é criar uma segunda fonte que um dia diverge.
 */
export async function listarFiltros(): Promise<FiltroArquivos[]> {
  const { data, error } = await supabase
    .from("filtros_arquivos")
    .select("*")
    .order("modulo", { ascending: true })
    .order("ordem", { ascending: true })
    .order("nome", { ascending: true });
  if (error) throw error;
  return (data || []).map(filtroDaLinha);
}

export async function salvarFiltro(f: Omit<FiltroArquivos, "id"> & { id?: string }): Promise<FiltroArquivos> {
  const payload: any = {
    nome: f.nome.trim(),
    modulo: f.modulo,
    pasta: normalizarPasta(f.pasta),
    tipo: f.tipo,
    ext: (f.ext || "").trim(),
    periodo: f.periodo,
    padrao: !!f.padrao,
    ordem: f.ordem ?? 0,
  };
  if (f.id) payload.id = f.id;

  /*
   * Só pode haver um padrão por painel, e quem garante isso é um índice único
   * no banco. Sem tirar o antigo antes, marcar um novo falharia com erro de
   * duplicidade em vez de simplesmente trocar — que é o que a pessoa quis dizer
   * ao marcar a caixa.
   */
  if (payload.padrao) {
    const limpar = supabase.from("filtros_arquivos").update({ padrao: false }).eq("modulo", f.modulo).eq("padrao", true);
    const { error: e0 } = f.id ? await limpar.neq("id", f.id) : await limpar;
    if (e0) throw e0;
  }

  const { data, error } = await supabase.from("filtros_arquivos").upsert(payload).select().single();
  if (error) throw error;
  return filtroDaLinha(data);
}

export async function excluirFiltro(id: string): Promise<void> {
  const { error } = await supabase.from("filtros_arquivos").delete().eq("id", id);
  if (error) throw error;
}
