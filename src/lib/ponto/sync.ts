import type { Empresa, Ficha, Funcionario } from "./types";
import {
  deleteEmpresa, deleteFicha, deleteFuncionario,
  upsertEmpresa, upsertFicha, upsertFuncionario, isUuid, parseSalario,
} from "./repo";

// Compara dois arrays por id e retorna adicionados/alterados/removidos.
function diffById<T extends { id: string }>(prev: T[], next: T[], eq: (a: T, b: T) => boolean) {
  const pm = new Map(prev.map((x) => [x.id, x]));
  const nm = new Map(next.map((x) => [x.id, x]));
  const adds: T[] = [];
  const updates: T[] = [];
  const dels: string[] = [];
  for (const [id, n] of nm) {
    const p = pm.get(id);
    if (!p) adds.push(n);
    else if (!eq(p, n)) updates.push(n);
  }
  for (const [id] of pm) if (!nm.has(id)) dels.push(id);
  return { adds, updates, dels };
}

const empEq = (a: Empresa, b: Empresa) =>
  a.nome === b.nome && a.cidade === b.cidade && a.uf === b.uf &&
  a.jSem === b.jSem && a.jSex === b.jSex && a.jSab === b.jSab && a.tol === b.tol &&
  a.corpus === b.corpus && a.carnaval === b.carnaval &&
  JSON.stringify(a.feriadosExtras) === JSON.stringify(b.feriadosExtras) &&
  JSON.stringify(a.setores || []) === JSON.stringify(b.setores || []) &&
  JSON.stringify(a.ocorrencias || []) === JSON.stringify(b.ocorrencias || []);

const funcEq = (a: Funcionario, b: Funcionario) =>
  a.nome === b.nome && a.jSem === b.jSem && a.jSex === b.jSex && a.jSab === b.jSab && a.tol === b.tol &&
  parseSalario(a.salario) === parseSalario(b.salario);

const fichaEq = (a: Ficha, b: Ficha) =>
  a.empresaId === b.empresaId && a.funcionarioId === b.funcionarioId &&
  a.funcionario === b.funcionario && a.setor === b.setor &&
  a.mes === b.mes && a.ano === b.ano && a.status === b.status && a.fechadaEm === b.fechadaEm &&
  JSON.stringify(a.jornada) === JSON.stringify(b.jornada) &&
  JSON.stringify(a.dias) === JSON.stringify(b.dias) &&
  JSON.stringify(a.obs) === JSON.stringify(b.obs) &&
  JSON.stringify(a.totais || null) === JSON.stringify(b.totais || null);

// Aplica o diff no Supabase. Silencioso em erros individuais (loga no console).
export async function syncEmpresasDelta(prev: Empresa[], next: Empresa[]) {
  // Empresas
  const de = diffById(prev, next, empEq);
  for (const e of [...de.adds, ...de.updates]) {
    if (!isUuid(e.id)) continue;
    try { await upsertEmpresa(e); } catch (err) { console.warn("[sync] empresa", e.nome, err); }
  }
  for (const id of de.dels) {
    try { await deleteEmpresa(id); } catch (err) { console.warn("[sync] del empresa", id, err); }
  }

  // Funcionários por empresa
  for (const nE of next) {
    if (!isUuid(nE.id)) continue;
    const pE = prev.find((x) => x.id === nE.id);
    const pf = (pE?.funcionarios || []);
    const nf = (nE.funcionarios || []);
    const df = diffById(pf, nf, funcEq);
    for (const f of df.adds) {
      try { await upsertFuncionario(nE.id, f, { includeSalario: parseSalario(f.salario) !== null }); } catch (err) { console.warn("[sync] func", f.nome, err); }
    }
    for (const f of df.updates) {
      const anterior = pf.find((x) => x.id === f.id);
      const salarioAnterior = parseSalario(anterior?.salario);
      const salarioNovo = parseSalario(f.salario);
      const includeSalario = salarioNovo !== null && salarioNovo !== salarioAnterior;
      try { await upsertFuncionario(nE.id, f, { includeSalario }); } catch (err) { console.warn("[sync] func", f.nome, err); }
    }
    for (const id of df.dels) {
      try { await deleteFuncionario(id); } catch (err) { console.warn("[sync] del func", id, err); }
    }
  }
}

/**
 * Resultado da sincronização de fichas.
 *
 * Existe porque antes daqui todo erro virava `console.warn` e sumia: a tela
 * dizia que estava tudo certo enquanto a ficha nunca chegava ao banco. Quem
 * chama decide o que mostrar, mas agora pode saber.
 */
export type ResultadoFichas = {
  gravadas: number;
  /** Fichas puladas por não terem empresa sincronizada — não são erro, mas também não foram salvas. */
  semEmpresa: string[];
  falhas: { id: string; nome: string; erro: string }[];
};

export async function syncFichasDelta(prev: Ficha[], next: Ficha[]): Promise<ResultadoFichas> {
  const d = diffById(prev, next, fichaEq);
  const r: ResultadoFichas = { gravadas: 0, semEmpresa: [], falhas: [] };

  for (const f of [...d.adds, ...d.updates]) {
    if (!isUuid(f.id) || !isUuid(f.empresaId)) {
      r.semEmpresa.push(f.funcionario || f.id);
      continue;
    }
    try {
      await upsertFicha(f);
      r.gravadas++;
    } catch (err: any) {
      console.warn("[sync] ficha", f.funcionario, err);
      r.falhas.push({ id: f.id, nome: f.funcionario || f.id, erro: err?.message || String(err) });
    }
  }
  for (const id of d.dels) {
    try {
      await deleteFicha(id);
    } catch (err: any) {
      console.warn("[sync] del ficha", id, err);
      r.falhas.push({ id, nome: id, erro: err?.message || String(err) });
    }
  }
  return r;
}

// Gera um UUID v4. Usa crypto.randomUUID quando disponível.
export function uuid(): string {
  if (typeof crypto !== "undefined" && typeof (crypto as any).randomUUID === "function") {
    return (crypto as any).randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
