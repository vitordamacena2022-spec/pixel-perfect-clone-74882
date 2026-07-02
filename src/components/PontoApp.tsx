import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Building2, Plus, Trash2, Pencil, Camera, Loader2, AlertTriangle,
  CheckCircle2, FileDown, ChevronLeft, X, CalendarDays, RotateCcw, Lock,
  Moon, Sun, Users, ChevronDown, LogOut,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Empresa, Ficha, Funcionario } from "@/lib/ponto/types";
import {
  MESES, OCORRENCIAS, SEM, UFS,
  calcDia, diasNoMes, fmtHM, holidaysFor, normTime, pad2,
} from "@/lib/ponto/calculo";
import {
  deleteEmpresa, deleteFicha, deleteFuncionario,
  listEmpresas, listFichas, upsertEmpresa, upsertFicha, upsertFuncionario,
} from "@/lib/ponto/repo";
import { PONTO_CSS } from "@/lib/ponto/styles";
import { exportXLSX, redimensionar } from "@/lib/ponto/xlsx";
import { lerCartaoIA } from "@/lib/ponto/ia.functions";

type Foto = { dataUrl: string; b64: string; name: string };

const novaFichaTmp = (emp: Empresa): Ficha => {
  const fu = emp.funcionarios?.[0];
  const now = new Date();
  const mesBase = now.getMonth() === 0 ? 12 : now.getMonth();
  const anoBase = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
  return {
    id: "",
    empresaId: emp.id,
    funcionarioId: fu?.id || "",
    funcionario: fu?.nome || "",
    mes: mesBase, ano: anoBase,
    jornada: {
      sem: fu?.jSem ?? emp.jSem ?? 8,
      sex: fu?.jSex ?? emp.jSex ?? 8,
      sab: fu?.jSab ?? emp.jSab ?? 4,
      tol: fu?.tol ?? emp.tol ?? 10,
      confirmada: false,
    },
    dias: {},
    obs: [],
    status: "rascunho",
    fechadaEm: null,
  };
};

const empFormVazio = (): any => ({
  nome: "", cidade: "", uf: "MT",
  jSem: 8, jSex: 8, jSab: 4, tol: 10,
  corpus: true, carnaval: false, feriadosExtras: [],
});

export default function PontoApp({ userEmail }: { userEmail: string }) {
  const qc = useQueryClient();
  const empresasQ = useQuery({ queryKey: ["empresas"], queryFn: listEmpresas });
  const fichasQ = useQuery({ queryKey: ["fichas"], queryFn: listFichas });
  const empresas = empresasQ.data || [];
  const fichas = fichasQ.data || [];

  const invEmp = () => qc.invalidateQueries({ queryKey: ["empresas"] });
  const invFic = () => qc.invalidateQueries({ queryKey: ["fichas"] });

  const [view, setView] = useState<"lancar" | "empresas" | "fichas">("lancar");
  const [draft, setDraft] = useState<Ficha | null>(null);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [lendo, setLendo] = useState(false);
  const [erroIA, setErroIA] = useState("");
  const [editEmp, setEditEmp] = useState<Empresa | null>(null);
  const [verFotos, setVerFotos] = useState(false);
  const [fechadaAgora, setFechadaAgora] = useState(false);
  const [tema, setTema] = useState<"claro" | "escuro">(
    () => (typeof window !== "undefined" && localStorage.getItem("cp_tema") === "escuro") ? "escuro" : "claro"
  );
  const [gaveta, setGaveta] = useState<string | null>(null);
  const [funcForm, setFuncForm] = useState<any>(null);
  const [salvarNoCadastro, setSalvarNoCadastro] = useState(true);
  const [confirmar, setConfirmar] = useState<{ msg: string; acao: () => void } | null>(null);
  const pedirConfirmacao = (msg: string, acao: () => void) => setConfirmar({ msg, acao });
  const [gavFicha, setGavFicha] = useState<string | null>(null);

  const [empForm, setEmpForm] = useState<any>(empFormVazio());
  const [efDia, setEfDia] = useState(""); const [efMes, setEfMes] = useState(""); const [efNome, setEfNome] = useState("");
  useEffect(() => {
    setEmpForm(editEmp ? { ...editEmp, feriadosExtras: editEmp.feriadosExtras || [] } : empFormVazio());
    setEfDia(""); setEfMes(""); setEfNome("");
  }, [editEmp]);

  const alternarTema = () => {
    const t = tema === "claro" ? "escuro" : "claro";
    setTema(t);
    try { localStorage.setItem("cp_tema", t); } catch {}
  };

  const empresaDo = (f: Ficha | null) => empresas.find((e) => e.id === f?.empresaId) || null;

  // ---------- MUTATIONS ----------
  const mUpsertEmp = useMutation({ mutationFn: (e: Empresa) => upsertEmpresa(e), onSuccess: invEmp });
  const mDeleteEmp = useMutation({ mutationFn: (id: string) => deleteEmpresa(id), onSuccess: () => { invEmp(); invFic(); } });
  const mUpsertFunc = useMutation({
    mutationFn: ({ empresaId, f }: { empresaId: string; f: Funcionario }) => upsertFuncionario(empresaId, f),
    onSuccess: invEmp,
  });
  const mDeleteFunc = useMutation({ mutationFn: (id: string) => deleteFuncionario(id), onSuccess: invEmp });
  const mUpsertFicha = useMutation({ mutationFn: (f: Ficha) => upsertFicha(f), onSuccess: invFic });
  const mDeleteFicha = useMutation({ mutationFn: (id: string) => deleteFicha(id), onSuccess: invFic });

  const lerCartaoFn = useServerFn(lerCartaoIA);

  const salvarFuncionario = async (empresaId: string, func: Funcionario | null, removerId?: string) => {
    if (removerId) await mDeleteFunc.mutateAsync(removerId);
    else if (func) await mUpsertFunc.mutateAsync({ empresaId, f: func });
  };

  const totaisDe = (fx: Ficha) => {
    if (fx.totais) return fx.totais;
    const emp = empresaDo(fx); const fer = holidaysFor(fx.mes, fx.ano, emp);
    let tw = 0, tp = 0, ex = 0, fa = 0;
    for (let d = 1; d <= diasNoMes(fx.mes, fx.ano); d++) {
      const wd = new Date(fx.ano, fx.mes - 1, d).getDay();
      const c = calcDia(fx.dias?.[d] || {}, wd, !!fer[d], fx.jornada, fx.jornada.tol);
      tw += c.worked; tp += c.prev;
      if (c.saldo > 0) ex += c.saldo; if (c.saldo < 0) fa += -c.saldo;
    }
    return { tw, tp, liq: tw - tp, ex, fa };
  };

  if (empresasQ.isLoading || fichasQ.isLoading) {
    return (
      <div className={`cp-app ${tema === "escuro" ? "dark" : ""}`}>
        <style>{PONTO_CSS}</style>
        <div className="cp-wrap"><div className="empty">
          <Loader2 size={22} style={{ animation: "spin 1s linear infinite" }} />
          <p>Carregando dados salvos…</p>
        </div></div>
      </div>
    );
  }
  if (empresasQ.isError || fichasQ.isError) {
    return (
      <div className={`cp-app ${tema === "escuro" ? "dark" : ""}`}>
        <style>{PONTO_CSS}</style>
        <div className="cp-wrap"><div className="empty">
          <AlertTriangle size={22} />
          <p>Não consegui carregar os dados. Recarregue a página.</p>
        </div></div>
      </div>
    );
  }

  // ---------- Ações da ficha (draft) ----------
  const setDia = (d: number, patch: any) =>
    setDraft((f) => f ? ({
      ...f,
      dias: {
        ...f.dias,
        [d]: { ...(f.dias[d] || { m: ["", ""], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false }), ...patch },
      },
    }) : f);

  const setPar = (d: number, k: "m" | "t" | "e", i: number, v: string) =>
    setDraft((f) => {
      if (!f) return f;
      const dia: any = f.dias[d] || { m: ["", ""], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
      const par = [...(dia[k] || ["", ""])];
      par[i] = v;
      return { ...f, dias: { ...f.dias, [d]: { ...dia, [k]: par } } };
    });

  async function executarLeitura() {
    if (!draft) return;
    setErroIA(""); setLendo(true);
    try {
      const { dados: out, cortada, reparada } = await lerCartaoFn({
        data: { fotos: fotos.map((f) => f.b64), mes: draft.mes, ano: draft.ano },
      }) as any;
      const dias: Record<string, any> = {};
      Object.entries((out.dias || {}) as Record<string, any>).forEach(([d, v]: any) => {
        if (+d < 1 || +d > diasNoMes(draft.mes, draft.ano)) return;
        dias[d] = {
          m: [(v.m?.[0]) || "", (v.m?.[1]) || ""],
          t: [(v.t?.[0]) || "", (v.t?.[1]) || ""],
          e: [(v.e?.[0]) || "", (v.e?.[1]) || ""],
          oc: "", inc: v.inc || [], ok: false,
        };
      });
      const obs: string[] = [...(out.obs || [])];
      if (cortada || reparada) {
        const lidos = Object.keys(dias).map(Number);
        const maxDia = lidos.length ? Math.max(...lidos) : 0;
        if (maxDia) dias[maxDia].inc = [...(dias[maxDia].inc || []), "leitura cortada aqui — confira"];
        obs.unshift(`A resposta da leitura foi ${cortada ? "cortada pelo limite" : "recuperada de um corte"}${maxDia ? ` — aproveitei os dias completos até o dia ${maxDia}` : ""}. Confira o fim do mês contra a foto e, se faltarem dias, rode a leitura de novo.`);
      }
      if (out.mes && out.mes !== draft.mes) obs.unshift(`A IA leu mês ${out.mes} no cartão, diferente do selecionado (${draft.mes}). Confira.`);
      if (out.ano && out.ano !== draft.ano) obs.unshift(`A IA leu ano ${out.ano} no cartão, diferente do selecionado (${draft.ano}). Confira.`);
      setDraft((f) => f ? ({ ...f, dias, obs, funcionario: f.funcionario || out.funcionario || "" }) : f);
    } catch (e: any) { setErroIA(e?.message || String(e)); }
    setLendo(false);
  }

  async function fecharPonto(totais: any) {
    if (!draft) return;
    const fx: Ficha = { ...draft, status: "fechada", fechadaEm: new Date().toISOString(), totais };
    const saved = await mUpsertFicha.mutateAsync(fx);
    setDraft(saved); setFechadaAgora(true);
  }

  async function salvarRascunho() {
    if (!draft) return;
    const saved = await mUpsertFicha.mutateAsync(draft);
    setDraft(saved);
  }

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    window.location.replace("/auth");
  };

  const Header = (
    <header className="cp-top">
      <div className="cp-brand">
        <span className="lbl">Escritório · Apuração de ponto · {userEmail}</span>
        <h1>Cartão de Ponto → Folha</h1>
      </div>
      <nav className="tabs" aria-label="Seções">
        {([["lancar", "Lançar ponto"], ["empresas", "Empresas"], ["fichas", "Fichas"]] as const).map(([k, n]) => (
          <button key={k} className={`tab ${view === k ? "on" : ""}`} onClick={() => { setView(k); setEditEmp(null); }}>{n}</button>
        ))}
        <button className="theme-btn" aria-label="Alternar modo noturno" title="Modo noturno" onClick={alternarTema}>
          {tema === "escuro" ? <Sun size={14} /> : <Moon size={14} />}
        </button>
        <button className="theme-btn" aria-label="Sair" title="Sair" onClick={signOut}><LogOut size={14} /></button>
      </nav>
    </header>
  );

  // ---------- EMPRESAS ----------
  const renderEmpresas = () => {
    const form = empForm, setForm = setEmpForm;
    const fd = efDia, setFd = setEfDia, fm = efMes, setFm = setEfMes, fn = efNome, setFn = setEfNome;
    const salvar = async () => {
      if (!form.nome.trim()) return;
      const e: Empresa = {
        id: form.id || "",
        nome: form.nome, cidade: form.cidade || "", uf: form.uf || "MT",
        jSem: +form.jSem || 0, jSex: +form.jSex || 0, jSab: +form.jSab || 0, tol: +form.tol || 0,
        corpus: !!form.corpus, carnaval: !!form.carnaval,
        feriadosExtras: form.feriadosExtras || [],
        funcionarios: [],
      };
      await mUpsertEmp.mutateAsync(e);
      setEditEmp(null); setEmpForm(empFormVazio());
    };
    return (<>
      <div className="card">
        <h2>{form.id ? "Editar empresa" : "Cadastrar empresa cliente"}</h2>
        <p className="lbl">Jornada padrão da empresa (pré-setada: 8h seg–sex · 4h sáb) — pré-preenche cada funcionário novo</p>
        <hr className="hr" />
        <div className="grid g3">
          <div className="fld"><span className="lbl">Nome da empresa</span><input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Ex.: Mercado Bom Preço LTDA" /></div>
          <div className="fld"><span className="lbl">Cidade</span><input value={form.cidade} onChange={(e) => setForm({ ...form, cidade: e.target.value })} placeholder="Para feriados municipais" /></div>
          <div className="fld"><span className="lbl">UF</span><select value={form.uf} onChange={(e) => setForm({ ...form, uf: e.target.value })}>{UFS.map((u) => <option key={u}>{u}</option>)}</select></div>
        </div>
        <div className="grid g4" style={{ marginTop: 14 }}>
          <div className="fld"><span className="lbl">Seg–qui (horas)</span><input className="mono" type="number" step="0.5" value={form.jSem} onChange={(e) => setForm({ ...form, jSem: e.target.value })} /></div>
          <div className="fld"><span className="lbl">Sexta (horas)</span><input className="mono" type="number" step="0.5" value={form.jSex} onChange={(e) => setForm({ ...form, jSex: e.target.value })} /></div>
          <div className="fld"><span className="lbl">Sábado (horas)</span><input className="mono" type="number" step="0.5" value={form.jSab} onChange={(e) => setForm({ ...form, jSab: e.target.value })} /></div>
          <div className="fld"><span className="lbl">Tolerância (min/dia)</span><input className="mono" type="number" value={form.tol} onChange={(e) => setForm({ ...form, tol: e.target.value })} /></div>
        </div>
        <div style={{ display: "flex", gap: 18, marginTop: 14, flexWrap: "wrap" }}>
          <label style={{ display: "flex", gap: 7, alignItems: "center", cursor: "pointer" }}><input type="checkbox" checked={form.corpus} onChange={(e) => setForm({ ...form, corpus: e.target.checked })} /> Observa Corpus Christi</label>
          <label style={{ display: "flex", gap: 7, alignItems: "center", cursor: "pointer" }}><input type="checkbox" checked={form.carnaval} onChange={(e) => setForm({ ...form, carnaval: e.target.checked })} /> Observa Carnaval (seg/ter)</label>
        </div>
        <hr className="hr" />
        <span className="lbl">Feriados municipais / estaduais (recorrentes)</span>
        <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div className="fld" style={{ width: 70 }}><span className="lbl">Dia</span><input className="mono" type="number" min="1" max="31" value={fd} onChange={(e) => setFd(e.target.value)} /></div>
          <div className="fld" style={{ width: 70 }}><span className="lbl">Mês</span><input className="mono" type="number" min="1" max="12" value={fm} onChange={(e) => setFm(e.target.value)} /></div>
          <div className="fld" style={{ flex: 1, minWidth: 180 }}><span className="lbl">Nome</span><input value={fn} onChange={(e) => setFn(e.target.value)} placeholder="Ex.: Aniversário da cidade" /></div>
          <button className="btn ghost sm" onClick={() => { if (+fd && +fm) { setForm({ ...form, feriadosExtras: [...form.feriadosExtras, { dia: +fd, mes: +fm, nome: fn || "Feriado local" }] }); setFd(""); setFm(""); setFn(""); } }}><Plus size={13} /> Incluir</button>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {form.feriadosExtras.map((f: any, i: number) => (
            <span key={i} className="fer-tag"><span className="num">{pad2(f.dia)}/{pad2(f.mes)}</span> {f.nome}
              <button className="mini-x" aria-label="Remover feriado" onClick={() => setForm({ ...form, feriadosExtras: form.feriadosExtras.filter((_: any, j: number) => j !== i) })}><X size={13} /></button></span>
          ))}
          {!form.feriadosExtras.length && <span className="lbl" style={{ textTransform: "none", letterSpacing: 0 }}>Nenhum cadastrado — os nacionais são automáticos.</span>}
        </div>
        <hr className="hr" />
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn" onClick={salvar} disabled={mUpsertEmp.isPending}><CheckCircle2 size={14} /> Salvar empresa</button>
          {form.id && <button className="btn ghost" onClick={() => setEditEmp(null)}>Cancelar</button>}
        </div>
      </div>
      <div className="card">
        <h2>Gaveteiro — empresas e funcionários ({empresas.length})</h2>
        {!empresas.length && <div className="empty"><Building2 size={22} /><p>Nenhuma empresa ainda. O cadastro acima leva menos de um minuto.</p></div>}
        {empresas.map((e) => {
          const aberto = gaveta === e.id;
          const fs = e.funcionarios || [];
          return (
            <div key={e.id} className="gav">
              <div className="gav-head" onClick={() => { setGaveta(aberto ? null : e.id); setFuncForm(null); }}>
                <div>
                  <strong>{e.nome}</strong>
                  <div className="lbl" style={{ marginTop: 3 }}>{e.cidade || "—"}/{e.uf} · padrão {e.jSem}h/{e.jSex}h/{e.jSab}h · tol {e.tol}min · {fs.length} funcionário(s){e.feriadosExtras?.length ? ` · ${e.feriadosExtras.length} feriado(s) local(is)` : ""}</div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }} onClick={(ev) => ev.stopPropagation()}>
                  <button className="btn ghost sm" onClick={() => { setEditEmp(e); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil size={13} /> Empresa</button>
                  <button className="btn ghost sm" onClick={() => pedirConfirmacao(`Excluir ${e.nome} e todos os funcionários desta gaveta?`, () => mDeleteEmp.mutate(e.id))}><Trash2 size={13} /></button>
                  <ChevronDown size={16} style={{ transform: aberto ? "rotate(180deg)" : "none", transition: "transform .15s" }} onClick={() => { setGaveta(aberto ? null : e.id); setFuncForm(null); }} />
                </div>
              </div>
              {aberto && (
                <div className="gav-body">
                  {fs.map((fu) => (
                    <div key={fu.id} className="func-row">
                      <div>
                        <strong>{fu.nome}</strong>
                        <div className="lbl" style={{ marginTop: 2 }}>carga individual: seg–qui {fu.jSem}h · sex {fu.jSex}h · sáb {fu.jSab}h · tol {fu.tol}min</div>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button className="btn ghost sm" onClick={() => setFuncForm({ empresaId: e.id, id: fu.id, nome: fu.nome, jSem: fu.jSem, jSex: fu.jSex, jSab: fu.jSab, tol: fu.tol })}><Pencil size={13} /></button>
                        <button className="btn ghost sm" onClick={() => pedirConfirmacao(`Remover ${fu.nome} do gaveteiro?`, () => salvarFuncionario(e.id, null, fu.id))}><Trash2 size={13} /></button>
                      </div>
                    </div>
                  ))}
                  {!fs.length && <p className="lbl" style={{ textTransform: "none", letterSpacing: 0 }}>Nenhum funcionário nesta gaveta ainda.</p>}
                  {funcForm && funcForm.empresaId === e.id ? (
                    <div style={{ marginTop: 12, borderTop: "1px dashed var(--line)", paddingTop: 12 }}>
                      <span className="lbl">{funcForm.id ? "Editar funcionário" : "Novo funcionário"} · carga horária individual</span>
                      <div className="fld" style={{ marginTop: 8 }}><span className="lbl">Nome</span><input value={funcForm.nome} onChange={(ev) => setFuncForm({ ...funcForm, nome: ev.target.value })} placeholder="Nome completo" /></div>
                      <div className="grid g4" style={{ marginTop: 10 }}>
                        {([["jSem", "Seg–qui (h)"], ["jSex", "Sexta (h)"], ["jSab", "Sábado (h)"], ["tol", "Tolerância (min)"]] as const).map(([k, n]) => (
                          <div className="fld" key={k}><span className="lbl">{n}</span>
                            <input className="mono" type="number" step={k === "tol" ? 1 : 0.5} value={funcForm[k]} onChange={(ev) => setFuncForm({ ...funcForm, [k]: ev.target.value })} /></div>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                        <button className="btn sm" onClick={() => {
                          if (!funcForm.nome.trim()) return;
                          salvarFuncionario(e.id, {
                            id: funcForm.id || "",
                            nome: funcForm.nome.trim(),
                            jSem: +funcForm.jSem || 0, jSex: +funcForm.jSex || 0,
                            jSab: +funcForm.jSab || 0, tol: +funcForm.tol || 0,
                          });
                          setFuncForm(null);
                        }}><CheckCircle2 size={13} /> Salvar funcionário</button>
                        <button className="btn ghost sm" onClick={() => setFuncForm(null)}>Cancelar</button>
                      </div>
                    </div>
                  ) : (
                    <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => setFuncForm({ empresaId: e.id, nome: "", jSem: e.jSem, jSex: e.jSex, jSab: e.jSab, tol: e.tol })}><Users size={13} /> Adicionar funcionário</button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>);
  };

  // ---------- LANÇAR ----------
  const renderLancar = () => {
    if (!draft) {
      return (<div className="card">
        <h2>Nova ficha de ponto</h2>
        <p style={{ color: "var(--ink-soft)", margin: "6px 0 0" }}>Fluxo: identificar → <strong>confirmar jornada</strong> (obrigatório em toda ficha nova) → foto do cartão → leitura por IA → conferência humana → fechar e exportar.</p>
        <hr className="hr" />
        {!empresas.length
          ? <div className="empty"><Building2 size={22} /><p>Cadastre a primeira empresa cliente para começar.</p><button className="btn" onClick={() => setView("empresas")}>Ir para o cadastro</button></div>
          : <button className="btn" onClick={() => { setDraft(novaFichaTmp(empresas[0])); setFotos([]); setErroIA(""); setFechadaAgora(false); }}><Plus size={14} /> Criar ficha</button>}
      </div>);
    }

    const f = draft, emp = empresaDo(f);
    const fer = holidaysFor(f.mes, f.ano, emp);
    const nDias = diasNoMes(f.mes, f.ano);
    const temLeitura = Object.keys(f.dias).length > 0;
    const fechada = f.status === "fechada";

    let tw = 0, tp = 0, ex = 0, fa = 0; const pend: number[] = [];
    for (let d = 1; d <= nDias; d++) {
      const wd = new Date(f.ano, f.mes - 1, d).getDay();
      const dia: any = f.dias[d] || {};
      const c = calcDia(dia, wd, !!fer[d], f.jornada, f.jornada.tol);
      tw += c.worked; tp += c.prev;
      if (c.saldo > 0) ex += c.saldo; if (c.saldo < 0) fa += -c.saldo;
      if (((dia.inc?.length || 0) > 0 || c.incompleto) && !dia.ok) pend.push(d);
    }
    const liq = tw - tp;
    const passo = fechada ? 5 : !f.funcionarioId ? 1 : !f.jornada.confirmada ? 2 : !temLeitura ? 3 : 4;

    return (<>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 18, flexWrap: "wrap", gap: 10 }}>
        <button className="btn ghost sm" onClick={() => { setDraft(null); setFotos([]); }}><ChevronLeft size={14} /> Fichas / nova</button>
        {fechada ? <span className="stamp green">Ponto fechado</span> : pend.length > 0 && temLeitura ? <span className="stamp">Aguardando conferência</span> : null}
      </div>
      <div className="steps" role="list">
        {["1 · Identificação", "2 · Jornada", "3 · Foto + IA", "4 · Conferência", "5 · Fechado"].map((s, i) => (
          <div key={s} role="listitem" className={`step ${passo === i + 1 ? "on" : passo > i + 1 ? "done" : ""}`}>{s}</div>
        ))}
      </div>

      <div className="card">
        <h2>Identificação</h2>
        <div className="grid g4" style={{ marginTop: 12 }}>
          <div className="fld"><span className="lbl">Empresa</span>
            <select disabled={fechada} value={f.empresaId} onChange={(e) => {
              const ne = empresas.find((x) => x.id === e.target.value);
              if (!ne) return;
              const fu = ne.funcionarios?.[0];
              setDraft({
                ...f, empresaId: ne.id, funcionarioId: fu?.id || "", funcionario: fu?.nome || "",
                jornada: { sem: fu?.jSem ?? ne.jSem, sex: fu?.jSex ?? ne.jSex, sab: fu?.jSab ?? ne.jSab, tol: fu?.tol ?? ne.tol, confirmada: false },
              });
            }}>
              {empresas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
            </select></div>
          <div className="fld"><span className="lbl">Funcionário</span>
            {(emp?.funcionarios || []).length || f.funcionarioId
              ? <select disabled={fechada} value={f.funcionarioId} onChange={(e) => {
                  const fu = emp?.funcionarios.find((x) => x.id === e.target.value);
                  if (!fu) return;
                  setDraft({ ...f, funcionarioId: fu.id, funcionario: fu.nome, jornada: { sem: fu.jSem, sex: fu.jSex, sab: fu.jSab, tol: fu.tol, confirmada: false } });
                }}>
                  {!(emp?.funcionarios || []).some((x) => x.id === f.funcionarioId) && <option value={f.funcionarioId}>{f.funcionario || "— selecione —"}{f.funcionario ? " (fora do gaveteiro)" : ""}</option>}
                  {(emp?.funcionarios || []).map((fu) => <option key={fu.id} value={fu.id}>{fu.nome}</option>)}
                </select>
              : <button className="btn ghost sm" style={{ justifyContent: "center" }} onClick={() => { setGaveta(f.empresaId); setView("empresas"); }}><Users size={13} /> Cadastrar no gaveteiro</button>}
          </div>
          <div className="fld"><span className="lbl">Mês</span><select disabled={fechada} value={f.mes} onChange={(e) => setDraft({ ...f, mes: +e.target.value })}>{MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
          <div className="fld"><span className="lbl">Ano</span><select disabled={fechada} value={f.ano} onChange={(e) => setDraft({ ...f, ano: +e.target.value })}>{[f.ano - 2, f.ano - 1, f.ano, f.ano + 1].filter((v, i, a) => a.indexOf(v) === i).map((a) => <option key={a}>{a}</option>)}</select></div>
        </div>
      </div>

      <div className="card" style={{ borderColor: f.jornada.confirmada ? "var(--green)" : "var(--red)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h2>Carga horária desta ficha</h2>
          {f.jornada.confirmada ? <span className="chip grn"><Lock size={10} style={{ verticalAlign: -1 }} /> confirmada</span> : <span className="chip red">confirmação obrigatória</span>}
        </div>
        <p className="lbl" style={{ marginTop: 4 }}>Carga individual do funcionário pré-carregada — confirme ou ajuste para esta ficha</p>
        <div className="grid g4" style={{ marginTop: 12 }}>
          {([["sem", "Seg–qui (h)"], ["sex", "Sexta (h)"], ["sab", "Sábado (h)"], ["tol", "Tolerância (min)"]] as const).map(([k, n]) => (
            <div className="fld" key={k}><span className="lbl">{n}</span>
              <input className="mono" type="number" step={k === "tol" ? 1 : 0.5} disabled={f.jornada.confirmada || fechada}
                value={(f.jornada as any)[k]} onChange={(e) => setDraft({ ...f, jornada: { ...f.jornada, [k]: +e.target.value || 0 } })} /></div>
          ))}
        </div>
        <div style={{ marginTop: 14, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
          {!f.jornada.confirmada
            ? <>
                <button className="btn red" disabled={!f.funcionarioId} title={!f.funcionarioId ? "Selecione o funcionário primeiro" : ""}
                  onClick={async () => {
                    if (salvarNoCadastro && f.funcionarioId && (emp?.funcionarios || []).some((x) => x.id === f.funcionarioId)) {
                      await salvarFuncionario(f.empresaId, {
                        id: f.funcionarioId, nome: f.funcionario,
                        jSem: f.jornada.sem, jSex: f.jornada.sex, jSab: f.jornada.sab, tol: f.jornada.tol,
                      });
                    }
                    setDraft({ ...f, jornada: { ...f.jornada, confirmada: true } });
                  }}><CheckCircle2 size={14} /> Confirmar jornada desta ficha</button>
                <label style={{ display: "flex", gap: 7, alignItems: "center", cursor: "pointer", fontSize: 13 }}>
                  <input type="checkbox" checked={salvarNoCadastro} onChange={(e) => setSalvarNoCadastro(e.target.checked)} />
                  Atualizar a carga individual deste funcionário no gaveteiro
                </label>
              </>
            : !fechada && <button className="btn ghost sm" onClick={() => setDraft({ ...f, jornada: { ...f.jornada, confirmada: false } })}><Pencil size={13} /> Editar (exige reconfirmar)</button>}
        </div>
      </div>

      {f.jornada.confirmada && !fechada && (
        <div className="card">
          <h2>Foto do cartão</h2>
          <p className="lbl" style={{ marginTop: 4 }}>Frente e verso (1ª/2ª quinzena) · qualquer qualidade — o que a IA não ler com segurança cai na conferência</p>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 12 }}>
            <label className="btn ghost" style={{ cursor: "pointer" }}>
              <Camera size={14} /> Adicionar foto(s)
              <input type="file" accept="image/*" multiple hidden onChange={async (ev) => {
                setErroIA("");
                try {
                  const arr: Foto[] = [];
                  for (const file of Array.from(ev.target.files || []).slice(0, 3 - fotos.length)) {
                    arr.push(await redimensionar(file));
                  }
                  setFotos((p) => [...p, ...arr]);
                }
                catch (e: any) { setErroIA(e.message); }
                (ev.target as HTMLInputElement).value = "";
              }} />
            </label>
            {fotos.map((ft, i) => (
              <span key={i} style={{ position: "relative" }}>
                <img className="thumb" src={ft.dataUrl} alt={`Foto ${i + 1}`} onClick={() => setVerFotos(true)} />
                <button className="mini-x" style={{ position: "absolute", top: 2, right: 2, background: "var(--surface)" }} aria-label="Remover foto" onClick={() => setFotos(fotos.filter((_, j) => j !== i))}><X size={13} /></button>
              </span>
            ))}
            <button className="btn" disabled={!fotos.length || lendo} onClick={executarLeitura}>
              {lendo ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Lendo cartão…</> : <>Ler cartão com IA</>}
            </button>
            {!temLeitura && <button className="btn ghost sm" onClick={() => setDia(1, {})}>Preencher manualmente</button>}
          </div>
          {erroIA && <div className="banner" style={{ marginTop: 12 }}><AlertTriangle size={16} color="var(--red)" /><div><strong>Leitura falhou.</strong> {erroIA}</div></div>}
        </div>
      )}

      {f.jornada.confirmada && temLeitura && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <h2>Conferência — {MESES[f.mes - 1]}/{f.ano}</h2>
            <div style={{ display: "flex", gap: 8 }}>
              {fotos.length > 0 && <button className="btn ghost sm" onClick={() => setVerFotos(!verFotos)}><Camera size={13} /> {verFotos ? "Ocultar fotos" : "Ver fotos"}</button>}
              {!fechada && <button className="btn ghost sm" onClick={() => pedirConfirmacao("Limpar todas as marcações lidas desta ficha?", () => setDraft((d) => d ? ({ ...d, dias: {}, obs: [] }) : d))}><RotateCcw size={13} /> Limpar</button>}
            </div>
          </div>
          {f.obs?.length > 0 && <div className="banner"><AlertTriangle size={16} color="var(--red)" /><div><strong>Observações da leitura:</strong><br />{f.obs.map((o, i) => <span key={i}>• {o}<br /></span>)}</div></div>}
          {pend.length > 0 && !fechada && (
            <div className="banner"><AlertTriangle size={16} color="var(--red)" />
              <div><strong>{pend.length} dia(s) exigem conferência humana antes de fechar o ponto:</strong> {pend.join(", ")}. Compare com a foto, corrija se preciso e marque ✓ Conferido em cada um.</div>
            </div>
          )}
          {verFotos && <div className="fotos-view">{fotos.map((ft, i) => <img key={i} src={ft.dataUrl} alt={`Cartão ${i + 1}`} />)}</div>}

          <div className="tblwrap">
            <table className="ledger">
              <thead><tr>
                <th>Dia</th><th>Sem</th><th>Ocorrência</th>
                <th colSpan={2}>Manhã E / S</th><th colSpan={2}>Tarde E / S</th><th colSpan={2}>Extra E / S</th>
                <th>Trab.</th><th>Prev.</th><th>Saldo</th><th>Conf.</th>
              </tr></thead>
              <tbody>
                {Array.from({ length: nDias }, (_, i) => i + 1).map((d) => {
                  const wd = new Date(f.ano, f.mes - 1, d).getDay();
                  const dia: any = f.dias[d] || { m: ["", ""], t: ["", ""], e: ["", ""], oc: "", inc: [], ok: false };
                  const c = calcDia(dia, wd, !!fer[d], f.jornada, f.jornada.tol);
                  const isPend = ((dia.inc?.length || 0) > 0 || c.incompleto);
                  const cls = fer[d] ? "hol" : wd === 0 ? "dom" : isPend && !dia.ok ? "inc" : isPend && dia.ok ? "okc" : "";
                  return (
                    <tr key={d} className={cls}>
                      <td className="num" style={{ fontWeight: 700 }}>{pad2(d)}</td>
                      <td className="num">{SEM[wd]}</td>
                      <td style={{ minWidth: 140 }}>
                        {fer[d]
                          ? <span className="chip">FERIADO · {fer[d]}</span>
                          : <select disabled={fechada} value={dia.oc || ""} onChange={(e) => setDia(d, { oc: e.target.value })} style={{ border: "1px solid var(--line)", borderRadius: 2, padding: "4px 5px", fontSize: 12, background: "var(--surface)", maxWidth: 160 }}>
                              {OCORRENCIAS.map((o) => <option key={o} value={o}>{o || "—"}</option>)}
                            </select>}
                        {dia.inc?.map((m: string, i: number) => <div key={i} className="chip red" style={{ marginTop: 4, display: "block" }}>IA: {m}</div>)}
                        {c.incompleto && <div className="chip red" style={{ marginTop: 4, display: "block" }}>par incompleto — não soma</div>}
                      </td>
                      {(["m", "t", "e"] as const).map((k) => [0, 1].map((i) => (
                        <td key={k + i}>
                          <input className="tin" disabled={fechada} value={dia[k]?.[i] || ""} placeholder="—"
                            onChange={(e) => setPar(d, k, i, e.target.value)}
                            onBlur={(e) => setPar(d, k, i, normTime(e.target.value) || e.target.value.trim())} />
                        </td>
                      )))}
                      <td className="num">{c.worked ? fmtHM(c.worked) : "—"}</td>
                      <td className="num">{c.prev ? fmtHM(c.prev) : "0:00"}</td>
                      <td className={`num ${c.saldo > 0 ? "pos" : c.saldo < 0 ? "neg" : ""}`}>{fmtHM(c.saldo, true)}</td>
                      <td>{isPend && !fechada && (
                        dia.ok
                          ? <span className="chip grn">✓ ok</span>
                          : <button className="btn red sm" onClick={() => setDia(d, { ok: true })}>✓ Conferido</button>
                      )}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <hr className="hr" />
          <div className="grid g4">
            {([["Trabalhado", fmtHM(tw)], ["Previsto", fmtHM(tp)], ["Extras (bruto)", fmtHM(ex)], ["Faltas (bruto)", fmtHM(fa)]] as const).map(([n, v]) => (
              <div key={n}><span className="lbl">{n}</span><div className="num" style={{ fontSize: 19, fontWeight: 700, marginTop: 3 }}>{v}</div></div>
            ))}
          </div>
          <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
            <div><span className="lbl">Saldo final</span>
              <div className={`num ${liq > 0 ? "pos" : liq < 0 ? "neg" : ""}`} style={{ fontSize: 26, fontWeight: 800 }}>{fmtHM(liq, true)}</div>
              <span className="lbl">{liq > 0 ? "horas extras" : liq < 0 ? "horas faltantes" : "em dia"} · tolerância {f.jornada.tol} min/dia (Súmula 366)</span>
            </div>
            <div style={{ flex: 1 }} />
            {fechadaAgora && <span className="stamp green big">Ponto fechado</span>}
            {!fechada
              ? <>
                  <button className="btn ghost" onClick={salvarRascunho} disabled={mUpsertFicha.isPending}>Salvar rascunho</button>
                  <button className="btn green" disabled={pend.length > 0 || mUpsertFicha.isPending} title={pend.length ? "Confira os dias pendentes primeiro" : ""}
                    onClick={() => fecharPonto({ tw, tp, liq, ex, fa })}><CheckCircle2 size={15} /> Fechar ponto</button>
                </>
              : <>
                  <button className="btn" onClick={() => exportXLSX(f, emp)}><FileDown size={14} /> Exportar Excel</button>
                  <button className="btn ghost" onClick={async () => {
                    const reopened: Ficha = { ...f, status: "rascunho", fechadaEm: null };
                    const saved = await mUpsertFicha.mutateAsync(reopened);
                    setDraft(saved); setFechadaAgora(false);
                  }}>Reabrir</button>
                </>}
          </div>
        </div>
      )}
    </>);
  };

  // ---------- FICHAS ----------
  const renderFichas = () => {
    const porEmp: Record<string, Ficha[]> = {};
    fichas.forEach((fx) => { (porEmp[fx.empresaId] = porEmp[fx.empresaId] || []).push(fx); });
    const ids = Object.keys(porEmp).sort((a, b) =>
      (empresas.find((e) => e.id === a)?.nome || "zzz").localeCompare(empresas.find((e) => e.id === b)?.nome || "zzz")
    );
    return (
      <div className="card">
        <h2>Arquivo de fichas ({fichas.length})</h2>
        <p className="lbl" style={{ marginTop: 4 }}>Organizado por empresa → competência → funcionário · extras e faltas visíveis sem abrir</p>
        {!fichas.length && <div className="empty"><CalendarDays size={22} /><p>Nenhuma ficha ainda. As fichas fechadas entram aqui automaticamente.</p></div>}
        {ids.map((id) => {
          const emp = empresas.find((e) => e.id === id);
          const lista = porEmp[id];
          const aberto = gavFicha === id;
          const porMes: Record<string, Ficha[]> = {};
          lista.forEach((fx) => { const k = `${fx.ano}-${pad2(fx.mes)}`; (porMes[k] = porMes[k] || []).push(fx); });
          const chaves = Object.keys(porMes).sort().reverse();
          return (
            <div key={id} className="gav">
              <div className="gav-head" onClick={() => setGavFicha(aberto ? null : id)}>
                <div>
                  <strong>{emp?.nome || "Empresa removida"}</strong>
                  <div className="lbl" style={{ marginTop: 3 }}>{lista.length} ficha(s) · {chaves.length} competência(s)</div>
                </div>
                <ChevronDown size={16} style={{ transform: aberto ? "rotate(180deg)" : "none", transition: "transform .15s" }} />
              </div>
              {aberto && (
                <div className="gav-body">
                  {chaves.map((k) => {
                    const [a, m] = k.split("-");
                    return (
                      <div key={k} style={{ marginBottom: 16 }}>
                        <span className="lbl" style={{ display: "block", borderBottom: "1px solid var(--line)", paddingBottom: 5, marginBottom: 4 }}>{MESES[+m - 1]} / {a} · {porMes[k].length} ficha(s)</span>
                        {porMes[k].sort((x, y) => (x.funcionario || "").localeCompare(y.funcionario || "")).map((fx) => {
                          const t = totaisDe(fx);
                          return (
                            <div key={fx.id} className="func-row">
                              <div style={{ minWidth: 200 }}>
                                <strong>{fx.funcionario || "—"}</strong>
                                <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                                  <span className={`chip ${t.ex > 0 ? "grn" : ""}`}>extras {fmtHM(t.ex)}</span>
                                  <span className={`chip ${t.fa > 0 ? "red" : ""}`}>faltas {fmtHM(t.fa)}</span>
                                  <span className={`chip ${t.liq > 0 ? "grn" : t.liq < 0 ? "red" : ""}`}>saldo {fmtHM(t.liq, true)}</span>
                                </div>
                              </div>
                              <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                                <span className={`stamp ${fx.status === "fechada" ? "green" : ""}`} style={{ fontSize: 9, padding: "4px 8px" }}>{fx.status === "fechada" ? "Fechada" : "Rascunho"}</span>
                                <button className="btn ghost sm" title="Exportar Excel" onClick={() => exportXLSX(fx, empresaDo(fx))}><FileDown size={13} /></button>
                                <button className="btn ghost sm" title="Abrir ficha" onClick={() => { setDraft(fx); setFotos([]); setFechadaAgora(false); setView("lancar"); }}><Pencil size={13} /></button>
                                <button className="btn ghost sm" title="Excluir" onClick={() => pedirConfirmacao(`Excluir a ficha de ${fx.funcionario || "?"} (${MESES[fx.mes - 1]}/${fx.ano})?`, () => mDeleteFicha.mutate(fx.id))}><Trash2 size={13} /></button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
        {fichas.length > 0 && <p className="lbl" style={{ marginTop: 12, textTransform: "none", letterSpacing: 0 }}>Obs.: as fotos do cartão não ficam salvas — só os dados apurados.</p>}
      </div>
    );
  };

  return (
    <div className={`cp-app ${tema === "escuro" ? "dark" : ""}`}>
      <style>{PONTO_CSS}</style>
      <div className="cp-wrap">
        {Header}
        {view === "empresas" && renderEmpresas()}
        {view === "lancar" && renderLancar()}
        {view === "fichas" && renderFichas()}
        {confirmar && (
          <div className="modal-bg" onClick={() => setConfirmar(null)}>
            <div className="modal" onClick={(ev) => ev.stopPropagation()}>
              <span className="lbl" style={{ display: "flex", alignItems: "center", gap: 7 }}><AlertTriangle size={13} color="var(--red)" /> Confirmação</span>
              <p>{confirmar.msg}</p>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn red" onClick={() => { const a = confirmar.acao; setConfirmar(null); a(); }}>Confirmar</button>
                <button className="btn ghost" onClick={() => setConfirmar(null)}>Cancelar</button>
              </div>
            </div>
          </div>
        )}
        <footer className="foot">
          <span>Escritório · Apuração de ponto</span>
          <span>Leitura por IA sujeita a conferência humana</span>
        </footer>
      </div>
    </div>
  );
}
