import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Ponte NAS — camada de servidor.
 * -------------------------------------------------------------
 * O navegador NUNCA fala com a ponte direto. Estas funções rodam no servidor,
 * exigem sessão Supabase e só então repassam a chamada para o NAS.
 *
 * O motivo é o `BRIDGE_TOKEN`: ele dá leitura, escrita e exclusão em toda a
 * pasta de arquivos do NAS. Qualquer variável com prefixo `VITE_` é embutida
 * no bundle JavaScript e servida a quem abrir a página — publicar o token ali
 * equivaleria a deixar o NAS aberto. Aqui ele fica em `process.env`, que só
 * existe no servidor, e o acesso passa a valer o mesmo que o login do painel.
 *
 * Requer duas variáveis de ambiente SEM o prefixo `VITE_`:
 *   BRIDGE_URL    https://<host>.<tailnet>.ts.net
 *   BRIDGE_TOKEN  token gerado com `openssl rand -hex 32`
 */

export type FsEntry = {
  name: string;
  path: string;
  kind: "folder" | "file";
  size?: number;
  updated_at?: string;
};

/**
 * Teto para o trânsito em base64. Download e upload passam inteiros pela
 * memória do servidor, então um arquivo muito grande derrubaria a função.
 * A ponte aceita até 200 MB; aqui o limite é bem menor de propósito.
 */
const MAX_BYTES = 25 * 1024 * 1024;

function config() {
  const url = process.env.BRIDGE_URL;
  const token = process.env.BRIDGE_TOKEN;
  if (!url || !token) {
    const faltando = [...(!url ? ["BRIDGE_URL"] : []), ...(!token ? ["BRIDGE_TOKEN"] : [])];
    throw new Error(`Ponte NAS não configurada: falta ${faltando.join(" e ")}.`);
  }
  return { url: url.replace(/\/+$/, ""), token };
}

/** Chama a ponte já autenticada, traduzindo o erro dela para uma Error normal. */
async function chamar(rota: string, init?: RequestInit): Promise<Response> {
  const { url, token } = config();

  let r: Response;
  try {
    r = await fetch(url + rota, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...((init?.headers as Record<string, string> | undefined) ?? {}),
      },
    });
  } catch {
    throw new Error("Ponte NAS inacessível. Verifique se o NAS está ligado e conectado.");
  }

  if (!r.ok) {
    let msg = `Ponte NAS respondeu ${r.status}.`;
    try {
      const j = await r.json();
      if (j?.erro) msg = String(j.erro);
    } catch {
      /* resposta sem corpo JSON — mantém a mensagem genérica */
    }
    throw new Error(msg);
  }
  return r;
}

/* ─────────────── validação de entrada ─────────────── */

const caminho = z.string().max(1024);

const sPasta = z.object({ pasta: caminho.default("") });
const sArquivo = z.object({ arquivo: caminho.min(1) });
const sRenomear = z.object({ de: caminho.min(1), para: caminho.min(1) });
const sExcluir = z.object({ caminhos: z.array(caminho.min(1)).min(1).max(500) });
const sEnviar = z.object({
  pasta: caminho.default(""),
  nome: z.string().min(1).max(255),
  base64: z.string().min(1),
  tipo: z.string().max(200).optional(),
});

/* ─────────────── rotas ─────────────── */

export const nasListar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => sPasta.parse(d))
  .handler(async ({ data }): Promise<FsEntry[]> => {
    const r = await chamar(`/nas/listar?pasta=${encodeURIComponent(data.pasta)}`);
    const j = await r.json();
    return (j?.itens ?? []) as FsEntry[];
  });

export const nasBaixar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => sArquivo.parse(d))
  .handler(async ({ data }) => {
    const r = await chamar(`/nas/baixar?arquivo=${encodeURIComponent(data.arquivo)}`);

    const declarado = Number(r.headers.get("content-length") ?? 0);
    if (declarado > MAX_BYTES) {
      throw new Error(
        `Arquivo grande demais para baixar pelo painel (${Math.round(declarado / 1048576)} MB). ` +
          `Use o acesso direto ao NAS.`,
      );
    }

    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new Error("Arquivo grande demais para baixar pelo painel.");

    return {
      nome: data.arquivo.split("/").pop() || "arquivo",
      tipo: r.headers.get("content-type") || "application/octet-stream",
      base64: buf.toString("base64"),
    };
  });

export const nasEnviar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => sEnviar.parse(d))
  .handler(async ({ data }) => {
    const bytes = Buffer.from(data.base64, "base64");
    if (bytes.length > MAX_BYTES) throw new Error("Arquivo grande demais para enviar pelo painel.");

    const fd = new FormData();
    fd.set("pasta", data.pasta);
    fd.set("file", new Blob([bytes], { type: data.tipo || "application/octet-stream" }), data.nome);

    // Sem Content-Type manual: o fetch monta o boundary do multipart sozinho.
    const r = await chamar("/nas/upload", { method: "POST", body: fd });
    const j = await r.json();
    return { salvos: (j?.salvos ?? []) as string[] };
  });

export const nasCriarPasta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => sPasta.parse(d))
  .handler(async ({ data }) => {
    const r = await chamar("/nas/criar-pasta", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pasta: data.pasta }),
    });
    const j = await r.json();
    return { pasta: String(j?.pasta ?? data.pasta) };
  });

export const nasRenomear = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => sRenomear.parse(d))
  .handler(async ({ data }) => {
    const r = await chamar("/nas/renomear", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ de: data.de, para: data.para }),
    });
    return (await r.json()) as { de: string; para: string };
  });

export const nasExcluir = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => sExcluir.parse(d))
  .handler(async ({ data }) => {
    const r = await chamar("/nas/excluir", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caminhos: data.caminhos }),
    });
    const j = await r.json();
    return { removidos: (j?.removidos ?? []) as string[] };
  });
