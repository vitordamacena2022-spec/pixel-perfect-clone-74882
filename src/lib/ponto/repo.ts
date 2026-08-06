import { supabase } from "@/integrations/supabase/client";
import type { Empresa, Ficha, Funcionario, Grupo, StatusFuncionario } from "./types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s?: string) => !!s && UUID_RE.test(s);

export function parseSalario(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  let s = String(value).trim();
  if (!s) return null;
  s = s.replace(/\s/g, "").replace(/[^0-9,.-]/g, "");
  if (!s || s === "-" || s === "," || s === ".") return null;

  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma >= 0 && lastDot >= 0) {
    const decimalSep = lastComma > lastDot ? "," : ".";
    const thousandsSep = decimalSep === "," ? "." : ",";
    s = s.replace(new RegExp(`\\${thousandsSep}`, "g"), "").replace(decimalSep, ".");
  } else if (lastComma >= 0) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (lastDot >= 0) {
    const parts = s.split(".");
    const decimalLike = parts.length === 2 && parts[1].length > 0 && parts[1].length <= 2;
    s = decimalLike ? s : s.replace(/\./g, "");
  }

  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/*
 * Normalizadores das colunas novas.
 *
 * Existem numa função só, exportada, porque as DUAS pontas precisam concordar:
 * quem lê do banco (`funcFromRow`) e quem compara para decidir se grava
 * (`funcEq`, em sync.ts). Se uma devolver `undefined` e a outra `""`, o diff
 * acusa diferença em todo sync, para todo funcionário, para sempre — upsert
 * infinito a cada tecla. Foi por isso que `salario` precisou de `parseSalario`.
 */
export function normStatus(v: unknown): StatusFuncionario {
  return v === "temporario" || v === "inativo" ? v : "ativo";
}

/** Data como o PostgREST devolve (`YYYY-MM-DD`) ou `null`. Nunca `undefined`, nunca `Date`. */
export function normData(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
  const s = String(v).trim();
  return s ? s.slice(0, 10) : null;
}

// ---------- GRUPOS ----------
export async function listGrupos(): Promise<Grupo[]> {
  const { data, error } = await supabase.from("grupos").select("*").order("nome");
  if (error) throw error;
  return (data || []).map((g: any) => ({ id: g.id, nome: g.nome || "" }));
}

export async function upsertGrupo(g: { id?: string; nome: string }): Promise<Grupo> {
  const payload: any = { nome: g.nome.trim() };
  if (isUuid(g.id)) payload.id = g.id;
  const { data, error } = await supabase.from("grupos").upsert(payload).select().single();
  if (error) throw error;
  return { id: data.id, nome: data.nome || "" };
}

export async function deleteGrupo(id: string) {
  if (!isUuid(id)) return;
  const { error } = await supabase.from("grupos").delete().eq("id", id);
  if (error) throw error;
}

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
    setores: Array.isArray(e.setores) ? e.setores : [],
    // Enquanto a coluna não existir no banco, `e.ocorrencias` vem undefined e a
    // empresa fica só com as ocorrências da CLT — sem quebrar nada.
    ocorrencias: Array.isArray(e.ocorrencias) ? e.ocorrencias : [],
    grupoId: e.grupo_id ?? null,
    /*
     * Nenhum filtro por status AQUI, de propósito.
     *
     * Filtrar inativo no repositório os tiraria do modelo inteiro — e
     * `calcularReciboFolha` e `abrirReciboDaFicha` procuram o funcionário da
     * ficha dentro de `emp.funcionarios`. Toda ficha histórica de desligado
     * passaria a dizer "selecione o funcionário", num mês fechado legítimo.
     * Quem esconde inativo é a renderização dos seletores.
     */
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
    salario: f.salario != null ? Number(f.salario) : null,
    // Leitura defensiva: enquanto a coluna não existir, todo mundo é 'ativo' e
    // nada muda de comportamento. É a escrita que quebra, não a leitura.
    status: normStatus(f.status),
    admissao: normData(f.admissao),
    demissao: normData(f.demissao),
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
  const payload: any = {
    nome: e.nome, cidade: e.cidade, uf: e.uf,
    j_sem: e.jSem, j_sex: e.jSex, j_sab: e.jSab, tol: e.tol,
    corpus: e.corpus, carnaval: e.carnaval,
    feriados_extras: e.feriadosExtras,
    setores: e.setores || [],
    ocorrencias: e.ocorrencias || [],
    grupo_id: isUuid(e.grupoId || "") ? e.grupoId : null,
  };
  if (isUuid(e.id)) payload.id = e.id;
  const { data, error } = await supabase.from("empresas").upsert(payload).select().single();
  if (error) throw error;
  return empresaFromRow(data, []);
}

export async function deleteEmpresa(id: string) {
  if (!isUuid(id)) return;
  const { error } = await supabase.from("empresas").delete().eq("id", id);
  if (error) throw error;
}

// ---------- FUNCIONARIOS ----------
export async function upsertFuncionario(empresaId: string, f: Funcionario, opts: { includeSalario?: boolean } = {}): Promise<Funcionario> {
  if (!isUuid(empresaId)) throw new Error("Empresa ainda não sincronizada.");
  const payload: any = {
    empresa_id: empresaId, nome: f.nome,
    j_sem: f.jSem, j_sex: f.jSex, j_sab: f.jSab, tol: f.tol,
    status: normStatus(f.status),
    admissao: normData(f.admissao),
    demissao: normData(f.demissao),
  };
  // Salário só entra no payload quando a chamada pediu explicitamente E há valor numérico.
  // Isso impede que fluxos de jornada enviem `salario: null` e apaguem o cadastro existente.
  if (opts.includeSalario && Object.prototype.hasOwnProperty.call(f, "salario")) {
    const salario = parseSalario((f as any).salario);
    if (salario !== null) payload.salario = salario;
  }
  if (isUuid(f.id)) payload.id = f.id;
  const { data, error } = await supabase.from("funcionarios").upsert(payload).select().single();
  if (error) throw error;
  return funcFromRow(data);
}
export async function deleteFuncionario(id: string) {
  if (!isUuid(id)) return;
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
    setor: r.setor || "",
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
  if (!isUuid(f.empresaId)) throw new Error("Empresa ainda não sincronizada.");
  const payload: any = {
    empresa_id: f.empresaId,
    funcionario_id: isUuid(f.funcionarioId) ? f.funcionarioId : null,
    funcionario_nome: f.funcionario,
    setor: f.setor || null,
    mes: f.mes, ano: f.ano,
    jornada: f.jornada, dias: f.dias, obs: f.obs,
    status: f.status, fechada_em: f.fechadaEm, totais: f.totais ?? null,
  };
  if (isUuid(f.id)) payload.id = f.id;
  const { data, error } = await supabase.from("fichas").upsert(payload).select().single();
  if (error) throw error;
  return fichaFromRow(data);
}

export async function deleteFicha(id: string) {
  if (!isUuid(id)) return;
  const { error } = await supabase.from("fichas").delete().eq("id", id);
  if (error) throw error;
}
