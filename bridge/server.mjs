/**
 * Ponte NAS — Barth Ribeiro RH
 * -------------------------------------------------------------
 * Servidor local (Node 18+, sem dependências) que expõe o sistema de
 * arquivos do NAS como uma API HTTP segura, acessível apenas pela rede
 * Tailscale.
 *
 * Segurança em camadas:
 *  1. Escuta só no IP Tailscale (BIND) — nunca em 0.0.0.0 por padrão.
 *  2. Token fixo obrigatório (Authorization: Bearer <BRIDGE_TOKEN>).
 *  3. Toda rota valida o caminho contra a raiz (anti path traversal).
 *  4. Escopos por token: ver / enviar / excluir e prefixos permitidos.
 *
 * Rotas:
 *   GET    /saude
 *   GET    /nas/listar?pasta=Empresa/2026-01
 *   GET    /nas/baixar?arquivo=Empresa/2026-01/a.pdf
 *   POST   /nas/upload            (multipart/form-data: pasta, file)
 *   POST   /nas/criar-pasta       {"pasta":"Empresa/2026-01"}
 *   POST   /nas/renomear          {"de":"a/x.pdf","para":"a/y.pdf"}
 *   DELETE /nas/excluir           {"caminhos":["a/x.pdf"]}
 */

import http from "node:http";
import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { timingSafeEqual } from "node:crypto";

const RAIZ = path.resolve(process.env.NAS_ROOT || "/mnt/NAS/BarthRibeiro/Arquivos");
const PORTA = Number(process.env.BRIDGE_PORT || 8787);
const BIND = process.env.BRIDGE_BIND || "127.0.0.1";
const ORIGENS = (process.env.BRIDGE_ORIGINS || "*").split(",").map((s) => s.trim());
const MAX_BYTES = Number(process.env.BRIDGE_MAX_UPLOAD || 200 * 1024 * 1024);

/**
 * Tokens: JSON com escopos. Ex.:
 * BRIDGE_TOKENS='[{"token":"abc","escopos":["ver","enviar","excluir"],"prefixos":[""]}]'
 * Fallback: BRIDGE_TOKEN=<token> com acesso total.
 */
function carregarTokens() {
  const bruto = process.env.BRIDGE_TOKENS;
  if (bruto) {
    try {
      return JSON.parse(bruto);
    } catch {
      console.error("BRIDGE_TOKENS inválido (JSON).");
      process.exit(1);
    }
  }
  const t = process.env.BRIDGE_TOKEN;
  if (!t || t.length < 24) {
    console.error("Defina BRIDGE_TOKEN (>= 24 caracteres) ou BRIDGE_TOKENS.");
    process.exit(1);
  }
  return [{ token: t, escopos: ["ver", "enviar", "excluir"], prefixos: [""] }];
}
const TOKENS = carregarTokens();

const igual = (a, b) => {
  const ba = Buffer.from(a || "");
  const bb = Buffer.from(b || "");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
};

function autenticar(req) {
  const h = req.headers.authorization || "";
  const t = h.startsWith("Bearer ") ? h.slice(7) : "";
  if (!t) return null;
  return TOKENS.find((c) => igual(c.token, t)) || null;
}

/** Resolve um caminho relativo dentro da raiz, barrando escapes. */
function resolver(rel = "") {
  const limpo = String(rel).replace(/^[/\\]+|[/\\]+$/g, "");
  const abs = path.resolve(RAIZ, limpo);
  if (abs !== RAIZ && !abs.startsWith(RAIZ + path.sep)) {
    const err = new Error("Caminho fora da raiz permitida.");
    err.status = 400;
    throw err;
  }
  return { abs, rel: path.relative(RAIZ, abs).split(path.sep).join("/") };
}

function autorizarPrefixo(cred, rel) {
  const ok = (cred.prefixos || [""]).some((p) => {
    const pp = String(p).replace(/^\/+|\/+$/g, "");
    return pp === "" || rel === pp || rel.startsWith(pp + "/");
  });
  if (!ok) {
    const err = new Error("Sem permissão para esta pasta.");
    err.status = 403;
    throw err;
  }
}

function exigir(cred, escopo) {
  if (!(cred.escopos || []).includes(escopo)) {
    const err = new Error("Escopo insuficiente: " + escopo);
    err.status = 403;
    throw err;
  }
}

function cors(req) {
  const origem = req.headers.origin || "";
  const permitido = ORIGENS.includes("*") ? origem || "*" : ORIGENS.includes(origem) ? origem : "";
  return {
    "Access-Control-Allow-Origin": permitido || "null",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

const json = (res, req, status, body) => {
  const data = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...cors(req) });
  res.end(data);
};

async function lerCorpo(req, limite = 5 * 1024 * 1024) {
  const partes = [];
  let total = 0;
  for await (const c of req) {
    total += c.length;
    if (total > limite) throw Object.assign(new Error("Corpo muito grande."), { status: 413 });
    partes.push(c);
  }
  return Buffer.concat(partes);
}

const lerJson = async (req) => {
  const b = await lerCorpo(req);
  if (!b.length) return {};
  try {
    return JSON.parse(b.toString("utf8"));
  } catch {
    throw Object.assign(new Error("JSON inválido."), { status: 400 });
  }
};

/** Parser multipart/form-data mínimo (campos de texto + arquivos). */
function parseMultipart(buffer, contentType) {
  const m = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || "");
  if (!m) throw Object.assign(new Error("Boundary ausente."), { status: 400 });
  const boundary = Buffer.from("--" + (m[1] || m[2]).trim());
  const campos = {};
  const arquivos = [];
  let pos = buffer.indexOf(boundary);
  while (pos !== -1) {
    const inicio = pos + boundary.length;
    if (buffer.slice(inicio, inicio + 2).toString() === "--") break;
    const fim = buffer.indexOf(boundary, inicio);
    if (fim === -1) break;
    const bloco = buffer.slice(inicio + 2, fim - 2);
    const corte = bloco.indexOf("\r\n\r\n");
    const cabecalho = bloco.slice(0, corte).toString("utf8");
    const corpo = bloco.slice(corte + 4);
    const nome = /name="([^"]*)"/i.exec(cabecalho)?.[1];
    const arquivo = /filename="([^"]*)"/i.exec(cabecalho)?.[1];
    if (arquivo) arquivos.push({ campo: nome, nome: path.basename(arquivo), dados: corpo });
    else if (nome) campos[nome] = corpo.toString("utf8");
    pos = fim;
  }
  return { campos, arquivos };
}

const sanitizarNome = (s) => String(s).replace(/[/\\]+/g, "_").replace(/\.{2,}/g, ".").trim() || "arquivo";

async function listar(rel) {
  const { abs } = resolver(rel);
  const entradas = await fs.readdir(abs, { withFileTypes: true });
  const itens = [];
  for (const e of entradas) {
    if (e.name.startsWith(".")) continue;
    const st = await fs.stat(path.join(abs, e.name)).catch(() => null);
    itens.push({
      name: e.name,
      path: [rel.replace(/^\/+|\/+$/g, ""), e.name].filter(Boolean).join("/"),
      kind: e.isDirectory() ? "folder" : "file",
      size: st?.size,
      updated_at: st?.mtime?.toISOString(),
    });
  }
  itens.sort((a, b) => (a.kind !== b.kind ? (a.kind === "folder" ? -1 : 1) : a.name.localeCompare(b.name)));
  return itens;
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://local");
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, cors(req));
      return res.end();
    }
    if (url.pathname === "/saude") return json(res, req, 200, { ok: true, raiz: RAIZ });

    const cred = autenticar(req);
    if (!cred) return json(res, req, 401, { erro: "Token inválido." });

    // ---- listar ----
    if (req.method === "GET" && url.pathname === "/nas/listar") {
      exigir(cred, "ver");
      const { rel } = resolver(url.searchParams.get("pasta") || "");
      autorizarPrefixo(cred, rel);
      return json(res, req, 200, { itens: await listar(rel) });
    }

    // ---- baixar ----
    if (req.method === "GET" && url.pathname === "/nas/baixar") {
      exigir(cred, "ver");
      const { abs, rel } = resolver(url.searchParams.get("arquivo") || "");
      autorizarPrefixo(cred, rel);
      const st = await fs.stat(abs);
      if (!st.isFile()) return json(res, req, 400, { erro: "Não é um arquivo." });
      res.writeHead(200, {
        "Content-Type": "application/octet-stream",
        "Content-Length": st.size,
        "Content-Disposition": `attachment; filename="${encodeURIComponent(path.basename(abs))}"`,
        ...cors(req),
      });
      return createReadStream(abs).pipe(res);
    }

    // ---- upload ----
    if (req.method === "POST" && url.pathname === "/nas/upload") {
      exigir(cred, "enviar");
      const corpo = await lerCorpo(req, MAX_BYTES);
      const { campos, arquivos } = parseMultipart(corpo, req.headers["content-type"]);
      const { abs, rel } = resolver(campos.pasta || "");
      autorizarPrefixo(cred, rel);
      await fs.mkdir(abs, { recursive: true });
      const salvos = [];
      for (const a of arquivos) {
        const destino = path.join(abs, sanitizarNome(a.nome));
        await fs.writeFile(destino, a.dados);
        salvos.push([rel, path.basename(destino)].filter(Boolean).join("/"));
      }
      return json(res, req, 200, { salvos });
    }

    // ---- criar pasta ----
    if (req.method === "POST" && url.pathname === "/nas/criar-pasta") {
      exigir(cred, "enviar");
      const { pasta } = await lerJson(req);
      const { abs, rel } = resolver(pasta || "");
      autorizarPrefixo(cred, rel);
      await fs.mkdir(abs, { recursive: true });
      return json(res, req, 200, { pasta: rel });
    }

    // ---- renomear / mover ----
    if (req.method === "POST" && url.pathname === "/nas/renomear") {
      exigir(cred, "enviar");
      const { de, para } = await lerJson(req);
      const o = resolver(de || "");
      const d = resolver(para || "");
      autorizarPrefixo(cred, o.rel);
      autorizarPrefixo(cred, d.rel);
      await fs.mkdir(path.dirname(d.abs), { recursive: true });
      await fs.rename(o.abs, d.abs);
      return json(res, req, 200, { de: o.rel, para: d.rel });
    }

    // ---- excluir ----
    if (req.method === "DELETE" && url.pathname === "/nas/excluir") {
      exigir(cred, "excluir");
      const { caminhos } = await lerJson(req);
      if (!Array.isArray(caminhos) || !caminhos.length) return json(res, req, 400, { erro: "caminhos vazio." });
      const removidos = [];
      for (const c of caminhos) {
        const { abs, rel } = resolver(c);
        if (abs === RAIZ) continue;
        autorizarPrefixo(cred, rel);
        await fs.rm(abs, { recursive: true, force: true });
        removidos.push(rel);
      }
      return json(res, req, 200, { removidos });
    }

    return json(res, req, 404, { erro: "Rota não encontrada." });
  } catch (e) {
    const status = e?.status || (e?.code === "ENOENT" ? 404 : 500);
    if (status >= 500) console.error(e);
    return json(res, req, status, { erro: e?.message || "Erro interno." });
  }
});

servidor.listen(PORTA, BIND, () => {
  console.log(`Ponte NAS ouvindo em http://${BIND}:${PORTA} — raiz: ${RAIZ}`);
});
