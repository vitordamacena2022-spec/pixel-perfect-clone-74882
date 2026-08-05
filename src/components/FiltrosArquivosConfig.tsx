/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { Plus, Trash2, Star, Loader2 } from "lucide-react";
import {
  MODULOS_FILTRO, filtroVazio, rotuloModulo, normalizarPasta,
  type FiltroArquivos, type PeriodoFiltro, type TipoFiltro,
} from "@/lib/arquivos/filtros";
import { listarFiltros, salvarFiltro, excluirFiltro } from "@/lib/arquivos/filtros.repo";
import { usePermissoes, podeEditar, podeExcluir } from "@/lib/permissions/usePermissoes";

const TIPOS: { v: TipoFiltro; nome: string }[] = [
  { v: "todos", nome: "Pastas e arquivos" },
  { v: "folder", nome: "Somente pastas" },
  { v: "file", nome: "Somente arquivos" },
];
const PERIODOS: { v: PeriodoFiltro; nome: string }[] = [
  { v: "todos", nome: "Qualquer data" },
  { v: "7", nome: "Últimos 7 dias" },
  { v: "30", nome: "Últimos 30 dias" },
  { v: "365", nome: "Último ano" },
];

/**
 * Cadastro dos filtros de busca em Arquivos, por painel.
 *
 * A busca varre o acervo inteiro. Quem trabalha no RH procura quase sempre
 * dentro de "Recursos Humanos" e pagava o preço de varrer o resto a cada
 * pesquisa. Aqui se guarda o recorte uma vez; a tela de Arquivos já abre com
 * ele quando é o padrão do painel da pessoa.
 */
export default function FiltrosArquivosConfig() {
  const perms = usePermissoes();
  const [filtros, setFiltros] = useState<FiltroArquivos[] | null>(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [novo, setNovo] = useState(filtroVazio());

  const editaveis = MODULOS_FILTRO.filter((m) => podeEditar(perms, m.key));

  const carregar = async () => {
    try {
      setErro("");
      setFiltros(await listarFiltros());
    } catch (e: any) {
      /*
       * Erro na tela, e não no console. Se a migration ainda não foi aplicada,
       * a mensagem do PostgREST ("relation ... does not exist") é exatamente o
       * que quem for depurar precisa ler — engolir isso vira "não salva e não
       * diz por quê", que é o defeito que já custou caro neste sistema.
       */
      setErro(e?.message || "Falha ao ler os filtros salvos.");
      setFiltros([]);
    }
  };

  useEffect(() => { if (!perms.loading) void carregar(); }, [perms.loading]);

  const incluir = async () => {
    const nome = novo.nome.trim();
    if (!nome) { setErro("Dê um nome ao filtro."); return; }
    if ((filtros || []).some((f) => f.modulo === novo.modulo && f.nome.toLowerCase() === nome.toLowerCase())) {
      setErro(`O painel ${rotuloModulo(novo.modulo)} já tem um filtro chamado "${nome}".`);
      return;
    }
    setSalvando(true);
    try {
      setErro("");
      await salvarFiltro({ ...novo, nome });
      setNovo(filtroVazio(novo.modulo));
      await carregar();
    } catch (e: any) {
      setErro(e?.message || "Falha ao salvar o filtro.");
    } finally {
      setSalvando(false);
    }
  };

  const tornarPadrao = async (f: FiltroArquivos) => {
    setSalvando(true);
    try {
      setErro("");
      await salvarFiltro({ ...f, padrao: !f.padrao });
      await carregar();
    } catch (e: any) {
      setErro(e?.message || "Falha ao mudar o padrão.");
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (f: FiltroArquivos) => {
    setSalvando(true);
    try {
      setErro("");
      await excluirFiltro(f.id);
      await carregar();
    } catch (e: any) {
      setErro(e?.message || "Falha ao remover o filtro.");
    } finally {
      setSalvando(false);
    }
  };

  if (perms.loading || filtros === null) {
    return <div className="card"><p className="lbl"><Loader2 size={13} style={{ animation: "spin 1s linear infinite" }} /> Carregando filtros…</p></div>;
  }

  return (
    <div className="card" data-testid="config-filtros">
      <h2>Filtros de busca em Arquivos</h2>
      <p className="lbl" style={{ marginTop: 4 }}>
        Cada filtro pertence a um <strong>painel</strong> e guarda a pasta onde a busca começa, mais tipo, extensões e período ·
        o marcado como <strong>padrão</strong> já vem aplicado ao abrir Arquivos, para não varrer o acervo inteiro a cada pesquisa
      </p>
      {erro && <p className="reason" data-testid="filtros-erro" style={{ marginTop: 8 }}>{erro}</p>}
      <hr className="hr" />

      {filtros.length === 0 ? (
        <p className="lbl">Nenhum filtro salvo ainda.</p>
      ) : (
        <table className="ledger"><thead><tr>
          <th>Nome</th><th>Painel</th><th>Pasta</th><th>Tipo</th><th>Extensões</th><th>Período</th><th>Padrão</th><th></th>
        </tr></thead><tbody>
          {filtros.map((f) => {
            const podeMexer = podeEditar(perms, f.modulo);
            return (
              <tr key={f.id} data-testid={`filtro-${f.id}`}>
                <td>{f.nome}</td>
                <td>{rotuloModulo(f.modulo)}</td>
                <td>{f.pasta || <span className="lbl">raiz</span>}</td>
                <td>{TIPOS.find((t) => t.v === f.tipo)?.nome}</td>
                <td>{f.ext || <span className="lbl">todas</span>}</td>
                <td>{PERIODOS.find((p) => p.v === f.periodo)?.nome}</td>
                <td>
                  <button
                    className={`btn ghost sm ${f.padrao ? "primary" : ""}`}
                    disabled={!podeMexer || salvando}
                    title={f.padrao ? "É o padrão deste painel" : "Usar como padrão deste painel"}
                    aria-pressed={f.padrao}
                    onClick={() => void tornarPadrao(f)}
                  >
                    <Star size={13} /> {f.padrao ? "padrão" : "definir"}
                  </button>
                </td>
                <td>
                  {podeExcluir(perms, f.modulo) && (
                    <button className="btn ghost sm" disabled={salvando} title="Remover" onClick={() => void remover(f)}>
                      <Trash2 size={13} />
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody></table>
      )}

      {editaveis.length === 0 ? (
        <p className="lbl" style={{ marginTop: 14 }}>Você não tem permissão de edição em nenhum painel.</p>
      ) : (
        <>
          <hr className="hr" />
          <div className="grid g3" style={{ alignItems: "end" }}>
            <div className="fld"><span className="lbl">Nome</span>
              <input className="inp" value={novo.nome} placeholder="Pastas do RH"
                onChange={(e) => setNovo({ ...novo, nome: e.target.value })} /></div>
            <div className="fld"><span className="lbl">Painel</span>
              <select className="inp" value={novo.modulo} onChange={(e) => setNovo({ ...novo, modulo: e.target.value })}>
                {editaveis.map((m) => <option key={m.key} value={m.key}>{m.nome}</option>)}
              </select></div>
            <div className="fld"><span className="lbl">Pasta onde a busca começa</span>
              <input className="inp" value={novo.pasta} placeholder="Recursos Humanos"
                onChange={(e) => setNovo({ ...novo, pasta: e.target.value })}
                onBlur={(e) => setNovo({ ...novo, pasta: normalizarPasta(e.target.value) })} /></div>
          </div>
          <div className="grid g3" style={{ marginTop: 10, alignItems: "end" }}>
            <div className="fld"><span className="lbl">Tipo</span>
              <select className="inp" value={novo.tipo} onChange={(e) => setNovo({ ...novo, tipo: e.target.value as TipoFiltro })}>
                {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.nome}</option>)}
              </select></div>
            <div className="fld"><span className="lbl">Extensões</span>
              <input className="inp" value={novo.ext} placeholder="pdf, xlsx"
                onChange={(e) => setNovo({ ...novo, ext: e.target.value })} /></div>
            <div className="fld"><span className="lbl">Modificado</span>
              <select className="inp" value={novo.periodo} onChange={(e) => setNovo({ ...novo, periodo: e.target.value as PeriodoFiltro })}>
                {PERIODOS.map((p) => <option key={p.v} value={p.v}>{p.nome}</option>)}
              </select></div>
          </div>
          <div style={{ marginTop: 12, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <label className="rec-chk" style={{ display: "flex", gap: 7, alignItems: "center", cursor: "pointer" }}>
              <input type="checkbox" checked={novo.padrao} onChange={(e) => setNovo({ ...novo, padrao: e.target.checked })} />
              Já vir aplicado ao abrir Arquivos
            </label>
            <button className="btn" disabled={salvando} onClick={() => void incluir()}>
              <Plus size={14} /> Salvar filtro
            </button>
            <span className="lbl">Só um filtro por painel pode ser o padrão — marcar um novo troca o anterior</span>
          </div>
        </>
      )}
    </div>
  );
}
