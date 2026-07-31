import { useEffect, useState } from "react";
import { listarUsuarios, criarUsuario, atualizarUsuario, removerUsuario, type UsuarioAdmin, type Papel } from "@/lib/permissions/users.functions";
import { GRUPOS_CAPACIDADES, capacidadePadrao, type Capacidade, type MapaCapacidades } from "@/lib/permissions/capacidades";

const MODULOS: { key: string; nome: string; ativo: boolean }[] = [
  { key: "rh", nome: "Departamento Pessoal (RH)", ativo: true },
  { key: "contabil", nome: "Contábil", ativo: false },
  { key: "fiscal", nome: "Fiscal", ativo: false },
  { key: "rural", nome: "Rural", ativo: false },
];

const PAPEIS: { key: Papel | ""; nome: string }[] = [
  { key: "", nome: "Sem acesso" },
  { key: "leitor", nome: "Leitor" },
  { key: "editor", nome: "Editor" },
  { key: "admin_setor", nome: "Admin do setor" },
];

export default function UsuariosAdmin() {
  const [users, setUsers] = useState<UsuarioAdmin[] | null>(null);
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);
  const [editando, setEditando] = useState<UsuarioAdmin | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState<{ email: string; senha: string; nome: string; admin_geral: boolean; permissoes: Record<string, Papel | "">; capacidades: MapaCapacidades }>({
    email: "", senha: "", nome: "", admin_geral: false, permissoes: {}, capacidades: {},
  });

  async function recarregar() {
    setErro("");
    try {
      const lista = await listarUsuarios();
      setUsers(lista);
    } catch (e: any) { setErro(e?.message || String(e)); setUsers([]); }
  }
  useEffect(() => { void recarregar(); }, []);

  function limpar() {
    setForm({ email: "", senha: "", nome: "", admin_geral: false, permissoes: {}, capacidades: {} });
    setCriando(false); setEditando(null);
  }

  async function salvarNovo() {
    setBusy(true); setErro("");
    try {
      const perms: Record<string, Papel> = {};
      for (const [m, p] of Object.entries(form.permissoes)) if (p) perms[m] = p as Papel;
      await criarUsuario({ data: { email: form.email, senha: form.senha, nome: form.nome, admin_geral: form.admin_geral, permissoes: perms, capacidades: form.capacidades } });
      limpar(); await recarregar();
    } catch (e: any) { setErro(e?.message || String(e)); }
    finally { setBusy(false); }
  }

  async function salvarEdicao() {
    if (!editando) return;
    setBusy(true); setErro("");
    try {
      await atualizarUsuario({ data: {
        user_id: editando.user_id,
        nome: form.nome,
        admin_geral: form.admin_geral,
        permissoes: form.permissoes,
        capacidades: form.capacidades,
        senha: form.senha || undefined,
      } });
      limpar(); await recarregar();
    } catch (e: any) { setErro(e?.message || String(e)); }
    finally { setBusy(false); }
  }

  async function excluir(u: UsuarioAdmin) {
    if (!confirm(`Excluir ${u.email}? Esta ação não pode ser desfeita.`)) return;
    setBusy(true); setErro("");
    try { await removerUsuario({ data: { user_id: u.user_id } }); await recarregar(); }
    catch (e: any) { setErro(e?.message || String(e)); }
    finally { setBusy(false); }
  }

  function iniciarEdicao(u: UsuarioAdmin) {
    setEditando(u); setCriando(false);
    setForm({
      email: u.email, senha: "", nome: u.nome, admin_geral: u.admin_geral,
      permissoes: { ...u.permissoes },
      capacidades: { ...(u.capacidades ?? {}) },
    });
  }

  const mostrarForm = criando || !!editando;

  function iniciais(u: UsuarioAdmin) {
    const base = (u.nome || u.email || "?").trim();
    const p = base.split(/[\s@._-]+/).filter(Boolean);
    return ((p[0]?.[0] || "") + (p[1]?.[0] || "")).toUpperCase() || "?";
  }

  return (
    <div>
      <div className="usr-head">
        <div>
          <h1 style={{ margin: 0 }}>Usuários</h1>
          <p className="sub" style={{ margin: "4px 0 0" }}>Gerenciamento de acessos do sistema Barth Ribeiro RH</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {mostrarForm ? (
            <>
              <button className="btn ghost" onClick={limpar} disabled={busy}>Cancelar</button>
              <button className="btn primary" disabled={busy} onClick={criando ? salvarNovo : salvarEdicao}>
                {busy ? "Salvando…" : criando ? "Criar usuário" : "Salvar alterações"}
              </button>
            </>
          ) : (
            <button className="btn primary" onClick={() => { limpar(); setCriando(true); }}>+ Novo usuário</button>
          )}
        </div>
      </div>

      {erro && <div className="card" style={{ borderColor: "var(--red)", color: "var(--red)", marginBottom: 14 }}>{erro}</div>}

      <div className="usr-grid">
        <div>
          {mostrarForm ? (
            <>
              <div className="usr-sec">
                <div className="usr-sec-h"><span>{criando ? "Novo usuário" : "Informações do perfil"}</span></div>
                <div className="usr-sec-b">
                  <div className="usr-fields">
                    <label className="usr-f"><span>E-mail corporativo</span>
                      <input className="inp" type="email" value={form.email} disabled={!criando}
                        style={{ fontFamily: "var(--mono)", fontSize: 13 }}
                        onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    </label>
                    <label className="usr-f"><span>Nome completo</span>
                      <input className="inp" value={form.nome} placeholder="Ex.: João Silva"
                        onChange={(e) => setForm({ ...form, nome: e.target.value })} />
                    </label>
                    <label className="usr-f"><span>{criando ? "Senha (mín. 8)" : "Nova senha (opcional)"}</span>
                      <input className="inp" type="password" placeholder="••••••••" value={form.senha}
                        onChange={(e) => setForm({ ...form, senha: e.target.value })} />
                    </label>
                    <label className="usr-toggle">
                      <input type="checkbox" checked={form.admin_geral}
                        onChange={(e) => setForm({ ...form, admin_geral: e.target.checked })} />
                      <span style={{ fontSize: 13.5, fontWeight: 500 }}>Administrador geral</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="usr-sec">
                <div className="usr-sec-h"><span>Permissões por módulo</span><span>Papel / acesso</span></div>
                <div>
                  {MODULOS.map((m) => (
                    <div className="usr-mod" key={m.key}>
                      <div className="nm">{m.nome}{!m.ativo && <span className="soon">(em breve)</span>}</div>
                      <select className="inp" value={form.permissoes[m.key] || ""}
                        onChange={(e) => setForm({ ...form, permissoes: { ...form.permissoes, [m.key]: e.target.value as any } })}>
                        {PAPEIS.map((p) => <option key={p.key} value={p.key}>{p.nome}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div className="usr-sec">
                <div className="usr-sec-h">
                  <span>Ações permitidas</span>
                  <span>Padrão / Permitir / Bloquear</span>
                </div>
                {form.admin_geral ? (
                  <div className="usr-sec-b" style={{ color: "var(--ink-faint)", fontSize: 13.5 }}>
                    Administrador geral tem todas as ações liberadas.
                  </div>
                ) : (
                  <div>
                    {GRUPOS_CAPACIDADES.map((g) => (
                      <div key={g.grupo}>
                        <div style={{
                          padding: "8px 14px", fontSize: 11, letterSpacing: ".08em", textTransform: "uppercase",
                          color: "var(--ink-faint)", background: "var(--surface-2, transparent)",
                          borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)",
                        }}>{g.grupo}</div>
                        {g.itens.map((it) => {
                          const papel = (form.permissoes["rh"] || undefined) as Papel | undefined;
                          const padrao = capacidadePadrao(papel, it.key as Capacidade);
                          const atual = form.capacidades[it.key];
                          const valor = atual === true ? "sim" : atual === false ? "nao" : "";
                          return (
                            <div className="usr-mod" key={it.key}>
                              <div className="nm">{it.nome}</div>
                              <select className="inp" value={valor}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  const caps = { ...form.capacidades };
                                  if (v === "") delete caps[it.key];
                                  else caps[it.key] = v === "sim";
                                  setForm({ ...form, capacidades: caps });
                                }}>
                                <option value="">Padrão do papel ({padrao ? "permitido" : "bloqueado"})</option>
                                <option value="sim">Permitir</option>
                                <option value="nao">Bloquear</option>
                              </select>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>

          ) : (
            <div className="usr-sec">
              <div className="usr-sec-h"><span>Perfil de acesso</span></div>
              <div className="usr-sec-b" style={{ color: "var(--ink-faint)", fontSize: 14 }}>
                Selecione um usuário na lista ao lado para editar, ou crie um novo acesso.
              </div>
            </div>
          )}
        </div>

        <div className="usr-sec">
          <div className="usr-sec-h">
            <span>Lista de usuários</span>
            <span className="usr-tag">{users?.length ?? "…"} total</span>
          </div>
          <div style={{ maxHeight: 620, overflowY: "auto" }}>
            {(users ?? []).map((u) => (
              <div key={u.user_id} className={`usr-row${editando?.user_id === u.user_id ? " on" : ""}`}
                onClick={() => iniciarEdicao(u)} role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter") iniciarEdicao(u); }}>
                <div className="usr-av">{iniciais(u)}</div>
                <div className="who">
                  <b>{u.nome || "—"}</b>
                  <small>{u.email}</small>
                </div>
                {u.admin_geral
                  ? <span className="usr-tag adm">Admin</span>
                  : <span className="usr-tag">{Object.keys(u.permissoes).length || 0} mód.</span>}
                <div className="usr-acts">
                  <button className="btn ghost sm" style={{ color: "var(--red)" }}
                    onClick={(e) => { e.stopPropagation(); void excluir(u); }}>Excluir</button>
                </div>
              </div>
            ))}
            {users && users.length === 0 && (
              <div style={{ padding: 18, opacity: .6, textAlign: "center", fontSize: 13 }}>Nenhum usuário.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

