/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  FolderOpen, Folder, FileText, FileSpreadsheet, Image as ImageIcon, FileIcon,
  ChevronRight, Home, Search, Upload, Download, Pencil, Trash2, RefreshCw, Plus, X, AlertCircle,
  SlidersHorizontal, Globe, CornerDownRight,
} from "lucide-react";
import {
  listar, upload, remover, renomear, baixar, type FsEntry, pathFor,
  indexar, invalidarIndice, pontuar, type IndexEntry,
} from "@/lib/arquivos/storage";
import { usePermissoes, pode } from "@/lib/permissions/usePermissoes";
import { filtroPadraoDe, rotuloModulo, type FiltroArquivos } from "@/lib/arquivos/filtros";
import { listarFiltros } from "@/lib/arquivos/filtros.repo";

const iconFor = (name: string) => {
  const ext = name.split(".").pop()?.toLowerCase() || "";
  if (["xlsx", "xls", "csv"].includes(ext)) return FileSpreadsheet;
  if (["png", "jpg", "jpeg", "webp", "gif", "heic"].includes(ext)) return ImageIcon;
  if (["pdf", "doc", "docx", "txt"].includes(ext)) return FileText;
  return FileIcon;
};

const fmtSize = (n?: number) => {
  if (n == null) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

const fmtDate = (s?: string) => {
  if (!s) return "—";
  try {
    return new Date(s).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch { return "—"; }
};

export default function ArquivosView() {
  const perms = usePermissoes();
  const podeEnviar = pode(perms, "arquivos.enviar");
  const podeExcluirArq = pode(perms, "arquivos.excluir");
  const [prefix, setPrefix] = useState("");
  const [items, setItems] = useState<FsEntry[]>([]);
  const [busca, setBusca] = useState("");
  const [termo, setTermo] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [renomeando, setRenomeando] = useState<FsEntry | null>(null);
  const [novoNome, setNovoNome] = useState("");
  const [confirmar, setConfirmar] = useState<{ msg: string; acao: () => void } | null>(null);
  const [novaPasta, setNovaPasta] = useState(false);
  const [nomePasta, setNomePasta] = useState("");
  const inputFile = useRef<HTMLInputElement | null>(null);

  // busca global
  const [global, setGlobal] = useState(true);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const [tipo, setTipo] = useState<"todos" | "folder" | "file">("todos");
  const [ext, setExt] = useState("");
  const [periodo, setPeriodo] = useState<"todos" | "7" | "30" | "365">("todos");
  const [indice, setIndice] = useState<IndexEntry[]>([]);
  const [indexando, setIndexando] = useState(false);

  /*
   * Filtros salvos por painel.
   *
   * O ganho não está em pré-preencher três campos: está na RAIZ da varredura.
   * A busca global indexa recursivamente a partir de `raizBusca`, e antes disso
   * ela sempre partia de "" — o acervo inteiro, a cada pesquisa. Com o filtro
   * do RH aplicado, ela começa dentro de "Recursos Humanos" e não gasta tempo
   * no resto.
   */
  const [filtros, setFiltros] = useState<FiltroArquivos[]>([]);
  const [filtroId, setFiltroId] = useState("");
  const filtroAtivo = filtros.find((f) => f.id === filtroId) || null;
  const raizBusca = filtroAtivo?.pasta || "";

  const carregar = async () => {
    setCarregando(true); setErro(null);
    try {
      const data = await listar(prefix);
      setItems(data);
    } catch (e: any) {
      setErro(e?.message || "Falha ao ler arquivos.");
    } finally {
      setCarregando(false);
    }
  };

  const recarregarTudo = async () => {
    invalidarIndice();
    setIndice([]);
    await carregar();
  };

  useEffect(() => { carregar(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [prefix]);

  /** Aplica um filtro salvo: recorte e ponto de partida da busca, de uma vez. */
  const aplicarFiltro = (f: FiltroArquivos | null) => {
    setFiltroId(f?.id || "");
    invalidarIndice();
    setIndice([]);
    if (!f) return;
    setTipo(f.tipo);
    setExt(f.ext);
    setPeriodo(f.periodo);
    setPrefix(f.pasta);
  };

  // Carrega os filtros do painel e aplica o padrão, se houver. A tela abre
  // pronta; sem padrão cadastrado nada muda em relação a antes.
  useEffect(() => {
    if (perms.loading) return;
    let vivo = true;
    listarFiltros()
      .then((lista) => {
        if (!vivo) return;
        setFiltros(lista);
        const padrao = filtroPadraoDe(lista, Object.keys(perms.modulos));
        if (padrao) aplicarFiltro(padrao);
      })
      // Filtro salvo é conveniência: sem ele a tela funciona igual, então uma
      // falha aqui não vira erro na cara de quem só quer ver os arquivos.
      .catch(() => { if (vivo) setFiltros([]); });
    return () => { vivo = false; };
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [perms.loading]);

  // debounce do termo digitado
  useEffect(() => {
    const t = setTimeout(() => setTermo(busca), 220);
    return () => clearTimeout(t);
  }, [busca]);

  const buscaGlobalAtiva = global && termo.trim().length >= 2;

  // constrói/atualiza o índice recursivo quando a busca global é usada
  useEffect(() => {
    if (!buscaGlobalAtiva || indice.length) return;
    let vivo = true;
    setIndexando(true);
    // É AQUI que o filtro salvo economiza tempo: a varredura recursiva começa
    // na pasta dele, e não na raiz do acervo.
    indexar(raizBusca)
      .then((r) => { if (vivo) setIndice(r); })
      .catch((e: any) => setErro(e?.message || "Falha ao indexar."))
      .finally(() => { if (vivo) setIndexando(false); });
    return () => { vivo = false; };
  }, [buscaGlobalAtiva, indice.length, raizBusca]);

  const reindexar = async () => {
    invalidarIndice();
    setIndexando(true);
    try { setIndice(await indexar(raizBusca, { force: true })); }
    catch (e: any) { setErro(e?.message || "Falha ao indexar."); }
    finally { setIndexando(false); }
  };

  const partes = prefix ? prefix.split("/") : [];

  const aplicaFiltros = (i: FsEntry) => {
    if (tipo !== "todos" && i.kind !== tipo) return false;
    if (ext.trim()) {
      if (i.kind === "folder") return false;
      const lista = ext.toLowerCase().split(/[,\s]+/).filter(Boolean).map((e) => e.replace(/^\./, ""));
      const e = i.name.split(".").pop()?.toLowerCase() || "";
      if (!lista.includes(e)) return false;
    }
    if (periodo !== "todos") {
      const dias = Number(periodo);
      if (!i.updated_at) return false;
      if (Date.now() - new Date(i.updated_at).getTime() > dias * 86400000) return false;
    }
    return true;
  };

  const resultados = useMemo<IndexEntry[]>(() => {
    if (!buscaGlobalAtiva) return [];
    return indice
      .filter(aplicaFiltros)
      .map((i) => ({ i, s: pontuar(termo, i.name, i.path) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s || a.i.path.localeCompare(b.i.path))
      .slice(0, 300)
      .map((r) => r.i);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [buscaGlobalAtiva, indice, termo, tipo, ext, periodo]);

  const filtrados = useMemo(() => {
    const q = termo.trim().toLowerCase();
    const arr = items.filter(aplicaFiltros).sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    if (!q) return arr;
    return arr.filter((i) => pontuar(q, i.name, i.path) > 0);
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [items, termo, tipo, ext, periodo]);

  const lista: FsEntry[] = buscaGlobalAtiva ? resultados : filtrados;
  const filtrosAtivos = (tipo !== "todos" ? 1 : 0) + (ext.trim() ? 1 : 0) + (periodo !== "todos" ? 1 : 0);

  const abrir = (i: FsEntry) => {
    if (i.kind === "folder") setPrefix(i.path);
    else baixar(i.path).catch((e) => setErro(e?.message || "Falha ao baixar."));
  };

  const enviarArquivos = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setCarregando(true); setErro(null);
    try {
      for (const f of Array.from(files)) {
        const p = prefix ? `${prefix}/${f.name}` : f.name;
        await upload(p, f, f.type || undefined);
      }
      await recarregarTudo();
    } catch (e: any) {
      setErro(e?.message || "Falha ao enviar arquivo.");
    } finally {
      setCarregando(false);
      if (inputFile.current) inputFile.current.value = "";
    }
  };

  const criarPasta = async () => {
    const nome = nomePasta.trim().replace(/[\\/]/g, "_");
    if (!nome) return;
    // Storage não tem pasta real: cria um placeholder .keep
    const p = prefix ? `${prefix}/${nome}/.keep` : `${nome}/.keep`;
    try {
      await upload(p, new Blob([""]), "text/plain");
      setNovaPasta(false); setNomePasta("");
      await recarregarTudo();
    } catch (e: any) {
      setErro(e?.message || "Falha ao criar pasta.");
    }
  };

  const confirmarRenomear = async () => {
    if (!renomeando) return;
    const nome = novoNome.trim();
    if (!nome || nome === renomeando.name) { setRenomeando(null); return; }
    const dir = renomeando.path.split("/").slice(0, -1).join("/");
    const dest = dir ? `${dir}/${nome}` : nome;
    try {
      await renomear(renomeando.path, dest);
      setRenomeando(null);
      await recarregarTudo();
    } catch (e: any) {
      setErro(e?.message || "Falha ao renomear.");
    }
  };

  const excluir = (i: FsEntry) => {
    setConfirmar({
      msg: `Excluir "${i.name}" definitivamente?`,
      acao: async () => {
        try {
          if (i.kind === "file") {
            await remover([i.path]);
          } else {
            // remove todo o subdiretório: listagem recursiva rasa (Supabase Storage não tem delete recursivo)
            const stack = [i.path]; const alvos: string[] = [];
            while (stack.length) {
              const cur = stack.pop()!;
              const sub = await listar(cur);
              for (const s of sub) {
                if (s.kind === "folder") stack.push(s.path);
                else alvos.push(s.path);
              }
            }
            if (alvos.length) await remover(alvos);
          }
          await recarregarTudo();
        } catch (e: any) { setErro(e?.message || "Falha ao excluir."); }
        finally { setConfirmar(null); }
      },
    });
  };

  const vazio = !carregando && !indexando && lista.length === 0;

  return (
    <>
      <div className="card">
        <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap", justifyContent: "space-between" }}>
          <div style={{ minWidth: 220 }}>
            <h2 style={{ margin: 0 }}>Arquivos</h2>
            <p className="lbl" style={{ marginTop: 4 }}>
              Estrutura padrão: <span className="mono">Empresa / AAAA-MM / …</span> — exportações do app são salvas aqui automaticamente.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <div className="searchbar" style={{ minWidth: 260 }}>
              <Search size={16} style={{ opacity: .5 }} />
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder={global ? "Buscar em todas as pastas…" : "Buscar nesta pasta…"}
              />
              {busca && <button className="mini-x" onClick={() => setBusca("")} aria-label="Limpar"><X size={14} /></button>}
            </div>
            <button
              className={`btn ${global ? "" : "ghost"}`}
              onClick={() => setGlobal((v) => !v)}
              title={global ? "Buscando em tudo (clique para limitar à pasta atual)" : "Buscando só na pasta atual"}
            >
              {global ? <Globe size={14} /> : <CornerDownRight size={14} />} {global ? "Tudo" : "Pasta atual"}
            </button>
            <button className={`btn ${filtrosAtivos ? "" : "ghost"}`} onClick={() => setFiltrosAbertos((v) => !v)}>
              <SlidersHorizontal size={14} /> Filtros{filtrosAtivos ? ` (${filtrosAtivos})` : ""}
            </button>
            <button className="btn ghost" onClick={() => { carregar(); if (indice.length) reindexar(); }} title="Atualizar">
              <RefreshCw size={14} /> Atualizar
            </button>
            {podeEnviar && <button className="btn ghost" onClick={() => setNovaPasta(true)}><Plus size={14} /> Nova pasta</button>}
            {podeEnviar && <button className="btn" onClick={() => inputFile.current?.click()}><Upload size={14} /> Enviar</button>}
            <input ref={inputFile} type="file" multiple hidden onChange={(e) => enviarArquivos(e.target.files)} />
          </div>
        </div>

        {filtrosAbertos && (
          <div
            style={{
              marginTop: 12, padding: 12, border: "1px solid var(--line)", borderRadius: 10,
              background: "var(--surface-2, var(--surface))", display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-end",
            }}
          >
            {filtros.length > 0 && (
              <label style={{ display: "grid", gap: 4 }}>
                <span className="lbl">Filtro salvo</span>
                <select
                  className="inp"
                  data-testid="filtro-salvo"
                  value={filtroId}
                  onChange={(e) => aplicarFiltro(filtros.find((f) => f.id === e.target.value) || null)}
                  style={{ minWidth: 190 }}
                >
                  <option value="">Nenhum · acervo inteiro</option>
                  {filtros.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome} · {rotuloModulo(f.modulo)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label style={{ display: "grid", gap: 4 }}>
              <span className="lbl">Tipo</span>
              <select className="inp" value={tipo} onChange={(e) => setTipo(e.target.value as any)}>
                <option value="todos">Pastas e arquivos</option>
                <option value="folder">Somente pastas</option>
                <option value="file">Somente arquivos</option>
              </select>
            </label>
            <label style={{ display: "grid", gap: 4 }}>
              <span className="lbl">Extensão</span>
              <input
                className="inp"
                value={ext}
                onChange={(e) => setExt(e.target.value)}
                placeholder="pdf, xlsx, jpg"
                style={{ minWidth: 160 }}
              />
            </label>
            <label style={{ display: "grid", gap: 4 }}>
              <span className="lbl">Modificado</span>
              <select className="inp" value={periodo} onChange={(e) => setPeriodo(e.target.value as any)}>
                <option value="todos">Qualquer data</option>
                <option value="7">Últimos 7 dias</option>
                <option value="30">Últimos 30 dias</option>
                <option value="365">Último ano</option>
              </select>
            </label>
            <button className="btn ghost sm" onClick={() => { aplicarFiltro(null); setTipo("todos"); setExt(""); setPeriodo("todos"); }}>
              Limpar filtros
            </button>
            <span className="lbl" style={{ marginLeft: "auto" }} data-testid="estado-indice">
              {indexando ? "Indexando…" : indice.length ? `${indice.length} itens indexados` : "Índice sob demanda"}
              {raizBusca && ` · busca começa em ${raizBusca}`}
            </span>
          </div>
        )}

        <nav style={{ marginTop: 12, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 4, fontSize: 13, color: "var(--ink-soft)" }}>
          <button className="btn ghost sm" onClick={() => setPrefix("")} title="Raiz"><Home size={13} /></button>
          {partes.map((p, i) => (
            <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <ChevronRight size={13} style={{ opacity: .4 }} />
              <button
                className="btn ghost sm"
                onClick={() => setPrefix(partes.slice(0, i + 1).join("/"))}
                style={{ fontWeight: i === partes.length - 1 ? 600 : 400, color: i === partes.length - 1 ? "var(--ink)" : "var(--ink-soft)" }}
              >
                {p}
              </button>
            </span>
          ))}
        </nav>
      </div>

      {erro && (
        <div className="card" style={{ borderColor: "var(--red)", background: "color-mix(in srgb, var(--red) 8%, var(--surface))" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--red)" }}>
            <AlertCircle size={16} /> <span>{erro}</span>
            <button className="btn ghost sm" style={{ marginLeft: "auto" }} onClick={() => setErro(null)}><X size={13} /></button>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {buscaGlobalAtiva && (
          <div style={{ padding: "8px 14px", borderBottom: "1px solid var(--line)", fontSize: 12, color: "var(--ink-soft)", display: "flex", gap: 8, alignItems: "center" }}>
            <Globe size={13} />
            {indexando ? "Procurando em todas as pastas…" : `${lista.length} resultado(s) em todo o acervo para “${termo}”.`}
          </div>
        )}
        {(carregando && !buscaGlobalAtiva) || (indexando && !lista.length) ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--ink-soft)" }}>Carregando…</div>
        ) : vazio ? (
          <div style={{ padding: 48, textAlign: "center" }}>
            <FolderOpen size={40} style={{ opacity: .35, margin: "0 auto 12px" }} />
            <h3 style={{ margin: 0, fontFamily: "'Fraunces', ui-serif, Georgia, serif", fontWeight: 600 }}>
              {termo || filtrosAtivos ? `Nada encontrado${termo ? ` para "${termo}"` : ""}.` : "Pasta vazia"}
            </h3>
            <p className="lbl" style={{ marginTop: 6, textTransform: "none", letterSpacing: 0 }}>
              {termo || filtrosAtivos ? "Tente outro termo ou limpe os filtros." : "Envie arquivos ou aguarde as exportações do app aparecerem aqui."}
            </p>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "var(--surface-2, var(--surface))", borderBottom: "1px solid var(--line)" }}>
                <th style={{ textAlign: "left", padding: "10px 14px", fontSize: 11, textTransform: "uppercase", letterSpacing: .5, color: "var(--ink-soft)", fontWeight: 600 }}>Nome</th>
                <th style={{ textAlign: "left", padding: "10px 14px", fontSize: 11, textTransform: "uppercase", letterSpacing: .5, color: "var(--ink-soft)", fontWeight: 600, width: 140 }}>Modificado</th>
                <th style={{ textAlign: "right", padding: "10px 14px", fontSize: 11, textTransform: "uppercase", letterSpacing: .5, color: "var(--ink-soft)", fontWeight: 600, width: 100 }}>Tamanho</th>
                <th style={{ width: 130 }} />
              </tr>
            </thead>
            <tbody>
              {lista.filter((i) => i.name !== ".keep").map((i) => {
                const Icon = i.kind === "folder" ? Folder : iconFor(i.name);
                const dir = i.path.split("/").slice(0, -1).join("/");
                return (
                  <tr key={i.path} style={{ borderBottom: "1px solid var(--line)" }}>
                    <td style={{ padding: "10px 14px" }}>
                      <button
                        onClick={() => abrir(i)}
                        style={{ display: "flex", alignItems: "center", gap: 10, background: "transparent", border: 0, padding: 0, cursor: "pointer", color: "var(--ink)", fontWeight: i.kind === "folder" ? 600 : 400, textAlign: "left" }}
                      >
                        <Icon size={18} style={{ color: i.kind === "folder" ? "var(--accent)" : "var(--ink-soft)", flexShrink: 0 }} />
                        <span style={{ display: "grid", gap: 2 }}>
                          <span>{i.name}</span>
                          {buscaGlobalAtiva && dir && (
                            <span className="mono" style={{ fontSize: 11, color: "var(--ink-soft)", fontWeight: 400 }}>{dir}</span>
                          )}
                        </span>
                      </button>
                    </td>
                    <td style={{ padding: "10px 14px", color: "var(--ink-soft)" }}>{fmtDate(i.updated_at)}</td>
                    <td style={{ padding: "10px 14px", textAlign: "right", color: "var(--ink-soft)" }} className="mono">
                      {i.kind === "folder" ? "—" : fmtSize(i.size)}
                    </td>
                    <td style={{ padding: "6px 14px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        {buscaGlobalAtiva && dir && (
                          <button className="btn ghost sm" title="Abrir pasta" onClick={() => { setPrefix(dir); setBusca(""); }}><FolderOpen size={13} /></button>
                        )}
                        {i.kind === "file" && (
                          <button className="btn ghost sm" title="Baixar" onClick={() => baixar(i.path)}><Download size={13} /></button>
                        )}
                        {podeEnviar && <button className="btn ghost sm" title="Renomear" onClick={() => { setRenomeando(i); setNovoNome(i.name); }}><Pencil size={13} /></button>}
                        {podeExcluirArq && <button className="btn ghost sm" title="Excluir" onClick={() => excluir(i)}><Trash2 size={13} /></button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {renomeando && (
        <div className="modal-bg" onClick={() => setRenomeando(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <span className="lbl">Renomear</span>
            <h3 style={{ marginTop: 4 }}>{renomeando.name}</h3>
            <input
              autoFocus
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirmarRenomear()}
              style={{ width: "100%", padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 8, background: "var(--surface)", color: "var(--ink)" }}
            />
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button className="btn" onClick={confirmarRenomear}>Salvar</button>
              <button className="btn ghost" onClick={() => setRenomeando(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {novaPasta && (
        <div className="modal-bg" onClick={() => setNovaPasta(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <span className="lbl">Nova pasta</span>
            <h3 style={{ marginTop: 4 }}>Nome da pasta</h3>
            <input
              autoFocus
              value={nomePasta}
              onChange={(e) => setNomePasta(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && criarPasta()}
              placeholder="ex: Empresa X"
              style={{ width: "100%", padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 8, background: "var(--surface)", color: "var(--ink)" }}
            />
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button className="btn" onClick={criarPasta}>Criar</button>
              <button className="btn ghost" onClick={() => setNovaPasta(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {confirmar && (
        <div className="modal-bg" onClick={() => setConfirmar(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <span className="lbl" style={{ display: "flex", alignItems: "center", gap: 7 }}><AlertCircle size={13} color="var(--red)" /> Confirmação</span>
            <h3>Tem certeza?</h3>
            <p>{confirmar.msg}</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn red" onClick={() => confirmar.acao()}>Excluir</button>
              <button className="btn ghost" onClick={() => setConfirmar(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export { pathFor };
