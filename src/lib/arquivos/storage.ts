import { supabase } from "@/integrations/supabase/client";

export const BUCKET = "arquivos";

export type FsEntry = {
  name: string;
  path: string;
  kind: "folder" | "file";
  size?: number;
  updated_at?: string;
};

const sanitize = (s: string) => (s || "").replace(/[\\/]+/g, "_").replace(/\s+/g, " ").trim();
const joinPath = (...parts: string[]) => parts.filter(Boolean).map((p) => p.replace(/^\/+|\/+$/g, "")).join("/");

export const pathFor = (empresa: string, ano: number, mes: number, filename: string) =>
  joinPath(sanitize(empresa || "sem-empresa"), `${ano}-${String(mes).padStart(2, "0")}`, sanitize(filename));

export async function listar(prefix: string): Promise<FsEntry[]> {
  const clean = prefix.replace(/^\/+|\/+$/g, "");
  const { data, error } = await supabase.storage.from(BUCKET).list(clean || undefined, {
    limit: 1000,
    sortBy: { column: "name", order: "asc" },
  });
  if (error) throw error;
  return (data || []).map((it: any): FsEntry => ({
    name: it.name,
    path: joinPath(clean, it.name),
    kind: it.id ? "file" : "folder",
    size: it.metadata?.size,
    updated_at: it.updated_at || it.created_at,
  }));
}

export async function upload(path: string, data: Blob | ArrayBuffer | Uint8Array, contentType?: string) {
  const { error } = await supabase.storage.from(BUCKET).upload(path, data as any, {
    upsert: true,
    contentType,
  });
  if (error) throw error;
}

export async function urlAssinada(path: string, seconds = 300) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, seconds);
  if (error) throw error;
  return data.signedUrl;
}

export async function baixar(path: string) {
  const url = await urlAssinada(path, 60);
  const a = document.createElement("a");
  a.href = url; a.download = path.split("/").pop() || "arquivo";
  document.body.appendChild(a); a.click(); a.remove();
}

export async function remover(paths: string[]) {
  if (!paths.length) return;
  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) throw error;
}

export async function renomear(from: string, to: string) {
  const { error } = await supabase.storage.from(BUCKET).move(from, to);
  if (error) throw error;
}

/** Fire-and-forget helper para salvar exportações do app na estrutura Empresa/AAAA-MM. */
export function autoSalvar(empresa: string, ano: number, mes: number, filename: string, data: Blob | ArrayBuffer | Uint8Array, contentType?: string) {
  const p = pathFor(empresa, ano, mes, filename);
  upload(p, data, contentType).catch((e) => console.warn("[arquivos] falha ao salvar", p, e));
}

export function xlsxBlob(wb: any, XLSX: any): Blob {
  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

/* ─────────────── Índice recursivo + busca global ─────────────── */

export type IndexEntry = FsEntry & { parent: string; depth: number };

type Cache = { at: number; raiz: string; itens: IndexEntry[] };
let cache: Cache | null = null;
const TTL = 60_000;

/** Percorre recursivamente o bucket a partir de `raiz` (BFS com paralelismo). */
export async function indexar(raiz = "", opts?: { force?: boolean; maxDepth?: number }): Promise<IndexEntry[]> {
  const clean = raiz.replace(/^\/+|\/+$/g, "");
  if (!opts?.force && cache && cache.raiz === clean && Date.now() - cache.at < TTL) return cache.itens;

  const maxDepth = opts?.maxDepth ?? 8;
  const out: IndexEntry[] = [];
  let nivel = [clean];
  let depth = 0;

  while (nivel.length && depth < maxDepth) {
    const lotes: string[] = [];
    // 8 listagens simultâneas por vez
    for (let i = 0; i < nivel.length; i += 8) {
      const fatia = nivel.slice(i, i + 8);
      const res = await Promise.all(fatia.map((p) => listar(p).catch(() => [] as FsEntry[])));
      res.forEach((entries, idx) => {
        const parent = fatia[idx];
        for (const e of entries) {
          if (e.name === ".keep") continue;
          out.push({ ...e, parent, depth });
          if (e.kind === "folder") lotes.push(e.path);
        }
      });
    }
    nivel = lotes;
    depth++;
  }

  cache = { at: Date.now(), raiz: clean, itens: out };
  return out;
}

export function invalidarIndice() { cache = null; }

const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Pontua o quanto `texto` combina com `termo`.
 * Retorna 0 quando não há relação. Quanto maior, melhor.
 */
export function pontuar(termo: string, nome: string, caminho: string): number {
  const q = norm(termo.trim());
  if (!q) return 1;
  const n = norm(nome);
  const c = norm(caminho);

  // cada palavra do termo precisa aparecer no nome OU no caminho
  const palavras = q.split(/\s+/).filter(Boolean);
  let score = 0;
  for (const w of palavras) {
    if (n === w) score += 100;
    else if (n.startsWith(w)) score += 60;
    else if (n.includes(w)) score += 40;
    else if (c.includes(w)) score += 15;
    else if (subsequencia(w, n)) score += 8;
    else return 0;
  }
  // caminhos mais curtos primeiro
  return score - caminho.split("/").length;
}

function subsequencia(q: string, alvo: string) {
  let i = 0;
  for (const ch of alvo) if (ch === q[i]) i++;
  return i === q.length;
}
