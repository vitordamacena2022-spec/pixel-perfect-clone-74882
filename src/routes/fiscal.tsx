import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import { FolderTree } from "@/components/explorer/FolderTree";
import { FileList } from "@/components/explorer/FileList";

export const Route = createFileRoute("/fiscal")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Painel Fiscal — Barth Ribeiro RH" },
      { name: "description", content: "Painel da parte fiscal — em construção." },
    ],
  }),
  component: FiscalPage,
});

const DARK_CSS = `
.explorer-dark { background: #0A0A0A; color: #E5E5E5; }
.explorer-dark .bg-white { background-color: #141414 !important; }
.explorer-dark .bg-neutral-50 { background-color: #0F0F0F !important; }
.explorer-dark .bg-neutral-100 { background-color: #1C1C1C !important; }
.explorer-dark .bg-white\\/60 { background-color: rgba(28,28,28,.6) !important; }
.explorer-dark .border-neutral-200 { border-color: #262626 !important; }
.explorer-dark .border-neutral-100 { border-color: #1F1F1F !important; }
.explorer-dark .text-neutral-900 { color: #F5F5F5 !important; }
.explorer-dark .text-neutral-800 { color: #E5E5E5 !important; }
.explorer-dark .text-neutral-700 { color: #D4D4D4 !important; }
.explorer-dark .text-neutral-600 { color: #B5B5B5 !important; }
.explorer-dark .text-neutral-500 { color: #8A8A8A !important; }
.explorer-dark .text-neutral-400 { color: #6E6E6E !important; }
.explorer-dark .hover\\:bg-white:hover { background-color: #1C1C1C !important; }
.explorer-dark .hover\\:bg-neutral-100:hover { background-color: #222 !important; }
.explorer-dark .hover\\:bg-\\[\\#F8F3E6\\]:hover { background-color: #2A2412 !important; }
.explorer-dark .bg-\\[\\#F8F3E6\\] { background-color: #2A2412 !important; color: #E8D8A0 !important; }
.explorer-dark .text-\\[\\#8A6D2B\\] { color: #E8D8A0 !important; }
`;

function FiscalPage() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    try {
      const t = localStorage.getItem("cp_tema");
      setDark(t === "escuro");
    } catch { /* ignore */ }
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    try { localStorage.setItem("cp_tema", next ? "escuro" : "claro"); } catch { /* ignore */ }
  };

  return (
    <div className={`flex h-screen flex-col ${dark ? "explorer-dark bg-[#0F0F0F]" : "bg-neutral-50"}`}>
      <style>{DARK_CSS}</style>
      <header className="flex items-center justify-between border-b border-neutral-200 bg-[#0A0A0A] px-4 py-3 text-white">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-neutral-300 hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Link>
          <div className="h-5 w-px bg-white/20" />
          <div>
            <div className="text-sm font-semibold">Painel Fiscal</div>
            <div className="text-xs text-neutral-400">Barth Ribeiro RH · em construção</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggle}
            className="flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-xs text-neutral-200 hover:bg-white/10"
            title={dark ? "Tema claro" : "Tema escuro"}
            aria-label={dark ? "Ativar tema claro" : "Ativar tema escuro"}
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {dark ? "Claro" : "Escuro"}
          </button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr_320px]">
        <FolderTree />
        <div className="flex min-h-0 items-center justify-center border-x border-neutral-200 bg-white p-8 text-center">
          <div className="max-w-sm">
            <div className="text-sm font-semibold text-neutral-800">Painel em branco</div>
            <p className="mt-1 text-xs text-neutral-500">
              Aqui vamos montar o painel da parte fiscal. Por enquanto, apenas a barra lateral e a área de arquivos estão disponíveis.
            </p>
          </div>
        </div>
        <div className="hidden lg:block">
          <FileList />
        </div>
      </div>
    </div>
  );
}
