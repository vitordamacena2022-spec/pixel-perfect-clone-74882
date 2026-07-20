import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import { Toolbar } from "@/components/explorer/Toolbar";
import { FolderTree } from "@/components/explorer/FolderTree";
import { FileList } from "@/components/explorer/FileList";
import { PreviewPane } from "@/components/explorer/PreviewPane";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/lib/theme";

export const Route = createFileRoute("/arquivos")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      throw redirect({ to: "/login", search: { next: location.href } });
    }
  },
  head: () => ({
    meta: [
      { title: "Explorador de Arquivos — Barth Ribeiro RH" },
      { name: "description", content: "Protótipo do explorador de arquivos da rede interna." },
    ],
  }),
  component: ArquivosPage,
});

const DARK_CSS = `
.dark .explorer-scope { background: #0A0A0A; color: #E5E5E5; }
.dark .explorer-scope .bg-white { background-color: #141414 !important; }
.dark .explorer-scope .bg-neutral-50 { background-color: #0F0F0F !important; }
.dark .explorer-scope .bg-neutral-100 { background-color: #1C1C1C !important; }
.dark .explorer-scope .bg-white\\/60 { background-color: rgba(28,28,28,.6) !important; }
.dark .explorer-scope .border-neutral-200 { border-color: #262626 !important; }
.dark .explorer-scope .border-neutral-100 { border-color: #1F1F1F !important; }
.dark .explorer-scope .text-neutral-900 { color: #F5F5F5 !important; }
.dark .explorer-scope .text-neutral-800 { color: #E5E5E5 !important; }
.dark .explorer-scope .text-neutral-700 { color: #D4D4D4 !important; }
.dark .explorer-scope .text-neutral-600 { color: #B5B5B5 !important; }
.dark .explorer-scope .text-neutral-500 { color: #8A8A8A !important; }
.dark .explorer-scope .text-neutral-400 { color: #6E6E6E !important; }
.dark .explorer-scope .hover\\:bg-white:hover { background-color: #1C1C1C !important; }
.dark .explorer-scope .hover\\:bg-neutral-100:hover { background-color: #222 !important; }
.dark .explorer-scope .hover\\:bg-\\[\\#F8F3E6\\]:hover { background-color: #2A2412 !important; }
.dark .explorer-scope .bg-\\[\\#F8F3E6\\] { background-color: #2A2412 !important; color: #E8D8A0 !important; }
.dark .explorer-scope .text-\\[\\#8A6D2B\\] { color: #E8D8A0 !important; }
.dark .explorer-scope pre { background-color: #1C1C1C !important; color: #D4D4D4 !important; }
`;

function ArquivosPage() {
  const [theme, , toggleTheme] = useTheme();
  const dark = theme === "dark";

  return (
    <div className={`explorer-scope flex h-screen flex-col ${dark ? "bg-[#0F0F0F]" : "bg-neutral-50"}`}>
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
            <div className="text-sm font-semibold">Explorador de Arquivos</div>
            <div className="text-xs text-neutral-400">Barth Ribeiro RH · protótipo</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-xs text-neutral-200 hover:bg-white/10"
            title={dark ? "Tema claro" : "Tema escuro"}
            aria-label={dark ? "Ativar tema claro" : "Ativar tema escuro"}
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {dark ? "Claro" : "Escuro"}
          </button>
          <div className="rounded-full border border-[#C5A04C]/40 px-2.5 py-0.5 text-xs text-[#C5A04C]">
            dados simulados
          </div>
        </div>
      </header>

      <Toolbar />

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[240px_1fr] lg:grid-cols-[260px_1fr_320px]">
        <FolderTree />
        <FileList />
        <div className="hidden lg:block">
          <PreviewPane />
        </div>
      </div>
    </div>
  );
}
