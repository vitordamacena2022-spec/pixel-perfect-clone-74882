import {
  nasListar,
  nasBaixar,
  nasEnviar,
  nasCriarPasta,
  nasRenomear,
  nasExcluir,
  type FsEntry,
} from "./ponte.functions";

/**
 * Backend de arquivos do painel.
 *
 * Fala com a Ponte NAS através das server functions de `ponte.functions.ts`
 * — nunca direto, porque o token da ponte não pode chegar ao navegador.
 * A interface pública deste módulo não mudou ao trocar de backend.
 */

export type { FsEntry };

const sanitize = (s: string) => (s || "").replace(/[\\/]+/g, "_").replace(/\s+/g, " ").trim();
const joinPath = (...parts: string[]) => parts.filter(Boolean).map((p) => p.replace(/^\/+|\/+$/g, "")).join("/");

export const pathFor = (empresa: string, ano: number, mes: number, filename: string) =>
  joinPath(sanitize(empresa || "sem-empresa"), `${ano}-${String(mes).padStart(2, "0")}`, sanitize(filename));

/** Separa "Empresa/2026-01/a.pdf" em pasta + nome. */
function partirCaminho(path: string) {
  const limpo = path.replace(/^\/+|\/+$/g, "");
  const i = limpo.lastIndexOf("/");
  return i === -1 ? { pasta: "", nome: limpo } : { pasta: limpo.slice(0, i), nome: limpo.slice(i + 1) };
}

/* ─────────────── base64 (o transporte até a server function) ─────────────── */

async function paraBase64(data: Blob | ArrayBuffer | Uint8Array): Promise<string> {
  const bytes =
    data instanceof Blob ? new Uint8Array(await data.arrayBuffer())
    : data instanceof Uint8Array ? data
    : new Uint8Array(data);

  // Em fatias: String.fromCharCode com array grande estoura a pilha.
  let bin = "";
  const fatia = 0x8000;
  for (let i = 0; i < bytes.length; i += fatia) {
    bin += String.fromCharCode(...bytes.subarray(i, i + fatia));
  }
  return btoa(bin);
}

function deBase64(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const buf = new ArrayBuffer(bin.length);
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return buf;
}

/* ─────────────── operações ─────────────── */

export async function listar(prefix: string): Promise<FsEntry[]> {
  return nasListar({ data: { pasta: prefix.replace(/^\/+|\/+$/g, "") } });
}

export async function upload(path: string, data: Blob | ArrayBuffer | Uint8Array, contentType?: string) {
  const { pasta, nome } = partirCaminho(path);
  await nasEnviar({ data: { pasta, nome, base64: await paraBase64(data), tipo: contentType } });
}

export async function criarPasta(pasta: string) {
  await nasCriarPasta({ data: { pasta: pasta.replace(/^\/+|\/+$/g, "") } });
}

export async function baixar(path: string) {
  const { nome, tipo, base64 } = await nasBaixar({ data: { arquivo: path } });
  const url = URL.createObjectURL(new Blob([deBase64(base64)], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome || path.split("/").pop() || "arquivo";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function remover(paths: string[]) {
  if (!paths.length) return;
  await nasExcluir({ data: { caminhos: paths } });
}

export async function renomear(from: string, to: string) {
  await nasRenomear({ data: { de: from, para: to } });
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

/** Percorre recursivamente a partir de `raiz` (BFS com paralelismo). */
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
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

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
