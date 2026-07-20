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
