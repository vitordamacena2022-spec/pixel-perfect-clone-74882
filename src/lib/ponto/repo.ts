import { supabase } from "@/integrations/supabase/client";
import type { Empresa, Ficha, Funcionario } from "./types";

// ---------- EMPRESAS ----------
function empresaFromRow(e: any, funcs: any[] = []): Empresa {
  return {
    id: e.id,
    nome: e.nome,
    cidade: e.cidade || "",
    uf: e.uf || "MT",
    jSem: Number(e.j_sem),
    jSex: Number(e.j_sex),
    jSab: Number(e.j_sab),
    tol: Number(e.tol),
    corpus: !!e.corpus,
    carnaval: !!e.carnaval,
    feriadosExtras: Array.isArray(e.feriados_extras) ? e.feriados_extras : [],
    funcionarios: funcs
      .filter((f) => f.empresa_id === e.id)
      .map(funcFromRow)
      .sort((a, b) => a.nome.localeCompare(b.nome)),
  };
}
function funcFromRow(f: any): Funcionario {
  return {
    id: f.id, nome: f.nome,
    jSem: Number(f.j_sem), jSex: Number(f.j_sex), jSab: Number(f.j_sab), tol: Number(f.tol),
  };
}

export async function listEmpresas(): Promise<Empresa[]> {
  const [{ data: emps, error: e1 }, { data: funcs, error: e2 }] = await Promise.all([
    supabase.from("empresas").select("*").order("nome"),
    supabase.from("funcionarios").select("*").order("nome"),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  return (emps || []).map((e) => empresaFromRow(e, funcs || []));
}

export async function upsertEmpresa(e: Empresa): Promise<Empresa> {
  const payload = {
    id: e.id || undefined,
    nome: e.nome, cidade: e.cidade, uf: e.uf,
    j_sem: e.jSem, j_sex: e.jSex, j_sab: e.jSab, tol: e.tol,
    corpus: e.corpus, carnaval: e.carnaval,
    feriados_extras: e.feriadosExtras,
  };
  const { data, error } = await supabase.from("empresas").upsert(payload).select().single();
  if (error) throw error;
  return empresaFromRow(data, []);
}

export async function deleteEmpresa(id: string) {
  const { error } = await supabase.from("empresas").delete().eq("id", id);
  if (error) throw error;
}

// ---------- FUNCIONARIOS ----------
export async function upsertFuncionario(empresaId: string, f: Funcionario): Promise<Funcionario> {
  const payload = {
    id: f.id || undefined, empresa_id: empresaId, nome: f.nome,
    j_sem: f.jSem, j_sex: f.jSex, j_sab: f.jSab, tol: f.tol,
  };
  const { data, error } = await supabase.from("funcionarios").upsert(payload).select().single();
  if (error) throw error;
  return funcFromRow(data);
}
export async function deleteFuncionario(id: string) {
  const { error } = await supabase.from("funcionarios").delete().eq("id", id);
  if (error) throw error;
}

// ---------- FICHAS ----------
function fichaFromRow(r: any): Ficha {
  return {
    id: r.id,
    empresaId: r.empresa_id,
    funcionarioId: r.funcionario_id || "",
    funcionario: r.funcionario_nome,
    mes: r.mes, ano: r.ano,
    jornada: r.jornada || { sem: 8, sex: 8, sab: 4, tol: 10, confirmada: false },
    dias: r.dias || {},
    obs: r.obs || [],
    status: r.status || "rascunho",
    fechadaEm: r.fechada_em,
    totais: r.totais || undefined,
  };
}

export async function listFichas(): Promise<Ficha[]> {
  const { data, error } = await supabase.from("fichas").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(fichaFromRow);
}

export async function upsertFicha(f: Ficha): Promise<Ficha> {
  const payload: any = {
    id: f.id || undefined,
    empresa_id: f.empresaId,
    funcionario_id: f.funcionarioId || null,
    funcionario_nome: f.funcionario,
    mes: f.mes, ano: f.ano,
    jornada: f.jornada, dias: f.dias, obs: f.obs,
    status: f.status, fechada_em: f.fechadaEm, totais: f.totais ?? null,
  };
  const { data, error } = await supabase.from("fichas").upsert(payload).select().single();
  if (error) throw error;
  return fichaFromRow(data);
}

export async function deleteFicha(id: string) {
  const { error } = await supabase.from("fichas").delete().eq("id", id);
  if (error) throw error;
}
