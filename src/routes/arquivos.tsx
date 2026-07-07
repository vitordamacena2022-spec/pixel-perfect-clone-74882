import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Toolbar } from "@/components/explorer/Toolbar";
import { FolderTree } from "@/components/explorer/FolderTree";
import { FileList } from "@/components/explorer/FileList";
import { PreviewPane } from "@/components/explorer/PreviewPane";

export const Route = createFileRoute("/arquivos")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Explorador de Arquivos — Barth Ribeiro RH" },
      { name: "description", content: "Protótipo do explorador de arquivos da rede interna." },
    ],
  }),
  component: ArquivosPage,
});

function ArquivosPage() {
  return (
    <div className="flex h-screen flex-col bg-neutral-50">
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
        <div className="rounded-full border border-[#C5A04C]/40 px-2.5 py-0.5 text-xs text-[#C5A04C]">
          dados simulados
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
