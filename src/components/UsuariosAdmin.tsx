import { useEffect, useState } from "react";
import { listarUsuarios, criarUsuario, atualizarUsuario, removerUsuario, type UsuarioAdmin, type Papel } from "@/lib/permissions/users.functions";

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

  const [form, setForm] = useState<{ email: string; senha: string; nome: string; admin_geral: boolean; permissoes: Record<string, Papel | ""> }>({
    email: "", senha: "", nome: "", admin_geral: false, permissoes: {},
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
    setForm({ email: "", senha: "", nome: "", admin_geral: false, permissoes: {} });
    setCriando(false); setEditando(null);
  }

  async function salvarNovo() {
    setBusy(true); setErro("");
    try {
      const perms: Record<string, Papel> = {};
      for (const [m, p] of Object.entries(form.permissoes)) if (p) perms[m] = p as Papel;
      await criarUsuario({ data: { email: form.email, senha: form.senha, nome: form.nome, admin_geral: form.admin_geral, permissoes: perms } });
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
    });
  }

  const mostrarForm = criando || !!editando;

  return (
    <div>
      <div className="ctx">
        <h1>Usuários</h1>
        <p className="sub">Gerencie acessos e papéis por módulo.</p>
      </div>

      {erro && <div className="card" style={{ borderColor: "#c94", color: "#b03", marginBottom: 12 }}>{erro}</div>}

      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
          <div>
            <strong>{users?.length ?? "…"}</strong> usuário(s) cadastrado(s)
          </div>
          {!mostrarForm && (
            <button className="btn primary" onClick={() => { limpar(); setCriando(true); }}>+ Novo usuário</button>
          )}
        </div>
      </div>

      {mostrarForm && (
        <div className="card" style={{ marginBottom: 14 }}>
          <h3 style={{ marginTop: 0 }}>{criando ? "Novo usuário" : `Editando ${editando?.email}`}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <label>E-mail
              <input className="inp" type="email" value={form.email} disabled={!criando}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label>Nome
              <input className="inp" value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </label>
            <label>{criando ? "Senha (mín. 8)" : "Nova senha (opcional)"}
              <input className="inp" type="password" value={form.senha}
                onChange={(e) => setForm({ ...form, senha: e.target.value })} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, alignSelf: "end" }}>
              <input type="checkbox" checked={form.admin_geral}
                onChange={(e) => setForm({ ...form, admin_geral: e.target.checked })} />
              Administrador geral
            </label>
          </div>
          <h4>Acesso por módulo</h4>
          <div style={{ display: "grid", gap: 8 }}>
            {MODULOS.map((m) => (
              <div key={m.key} style={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "center", gap: 8 }}>
                <div>{m.nome}{!m.ativo && <span style={{ opacity: .55, marginLeft: 6, fontSize: 12 }}>(em breve)</span>}</div>
                <select className="inp" value={form.permissoes[m.key] || ""}
                  onChange={(e) => setForm({ ...form, permissoes: { ...form.permissoes, [m.key]: e.target.value as any } })}>
                  {PAPEIS.map((p) => <option key={p.key} value={p.key}>{p.nome}</option>)}
                </select>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "flex-end" }}>
            <button className="btn ghost" onClick={limpar} disabled={busy}>Cancelar</button>
            <button className="btn primary" disabled={busy} onClick={criando ? salvarNovo : salvarEdicao}>
              {busy ? "Salvando…" : criando ? "Criar usuário" : "Salvar alterações"}
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", opacity: .7 }}>
              <th style={{ padding: "8px 6px" }}>Nome</th>
              <th style={{ padding: "8px 6px" }}>E-mail</th>
              <th style={{ padding: "8px 6px" }}>Admin geral</th>
              <th style={{ padding: "8px 6px" }}>Módulos</th>
              <th style={{ padding: "8px 6px" }}></th>
            </tr>
          </thead>
          <tbody>
            {(users ?? []).map((u) => (
              <tr key={u.user_id} style={{ borderTop: "1px solid rgba(127,127,127,.15)" }}>
                <td style={{ padding: "8px 6px" }}>{u.nome || "—"}</td>
                <td style={{ padding: "8px 6px" }}>{u.email}</td>
                <td style={{ padding: "8px 6px" }}>{u.admin_geral ? "Sim" : "—"}</td>
                <td style={{ padding: "8px 6px", fontSize: 13 }}>
                  {Object.entries(u.permissoes).map(([m, p]) => <span key={m} style={{ marginRight: 8 }}>{m}: <b>{p}</b></span>)}
                  {Object.keys(u.permissoes).length === 0 && <span style={{ opacity: .5 }}>—</span>}
                </td>
                <td style={{ padding: "8px 6px", whiteSpace: "nowrap", textAlign: "right" }}>
                  <button className="btn ghost sm" onClick={() => iniciarEdicao(u)}>Editar</button>
                  <button className="btn ghost sm" style={{ color: "#b03" }} onClick={() => excluir(u)}>Excluir</button>
                </td>
              </tr>
            ))}
            {users && users.length === 0 && (
              <tr><td colSpan={5} style={{ padding: 12, opacity: .6, textAlign: "center" }}>Nenhum usuário.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
