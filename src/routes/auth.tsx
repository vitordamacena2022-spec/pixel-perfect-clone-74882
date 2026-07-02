import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Entrar · Cartão de Ponto" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/" });
    });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(""); setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email, password: senha,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
      }
      navigate({ to: "/" });
    } catch (err: any) {
      setErro(err?.message || "Erro ao entrar.");
    } finally { setBusy(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#E7E4DC", padding: 20, fontFamily: "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif" }}>
      <div style={{ background: "#FCFBF8", border: "1px solid #D8D4C8", borderRadius: 14, padding: 28, maxWidth: 400, width: "100%", boxShadow: "0 8px 24px rgba(28,32,40,.07)" }}>
        <div style={{ fontFamily: "ui-monospace,'SF Mono',monospace", fontSize: 10.5, letterSpacing: 1.6, textTransform: "uppercase", color: "#5D6157" }}>Escritório · Apuração de ponto</div>
        <h1 style={{ margin: "4px 0 20px", fontSize: 22, fontWeight: 800, color: "#23272E", letterSpacing: -0.3 }}>Cartão de Ponto → Folha</h1>
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontFamily: "ui-monospace,monospace", fontSize: 10.5, letterSpacing: 1.6, textTransform: "uppercase", color: "#5D6157" }}>E-mail</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
              style={{ border: "1px solid #D8D4C8", background: "#FCFBF8", borderRadius: 9, padding: "9px 11px", fontSize: 14 }} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <span style={{ fontFamily: "ui-monospace,monospace", fontSize: 10.5, letterSpacing: 1.6, textTransform: "uppercase", color: "#5D6157" }}>Senha</span>
            <input type="password" required minLength={6} autoComplete={mode === "in" ? "current-password" : "new-password"} value={senha} onChange={(e) => setSenha(e.target.value)}
              style={{ border: "1px solid #D8D4C8", background: "#FCFBF8", borderRadius: 9, padding: "9px 11px", fontSize: 14 }} />
          </label>
          {erro && <div style={{ background: "#FAEDEA", border: "1.5px solid #B5342A", padding: "10px 12px", borderRadius: 3, fontSize: 13 }}>{erro}</div>}
          <button type="submit" disabled={busy} style={{ marginTop: 6, background: "#23272E", color: "#FCFBF8", border: "1px solid #23272E", borderRadius: 9, padding: "11px 16px", fontFamily: "ui-monospace,monospace", fontSize: 11.5, letterSpacing: 1, textTransform: "uppercase", cursor: "pointer", opacity: busy ? 0.5 : 1 }}>
            {busy ? "Aguarde…" : mode === "in" ? "Entrar" : "Criar conta"}
          </button>
          <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setErro(""); }}
            style={{ background: "transparent", border: "none", color: "#5D6157", fontSize: 13, cursor: "pointer", marginTop: 4 }}>
            {mode === "in" ? "Não tem conta? Criar" : "Já tem conta? Entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
