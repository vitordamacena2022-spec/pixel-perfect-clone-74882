import { useState } from "react";
import { Search, FolderPlus, Pencil, Trash2, LayoutGrid, List, Home, ChevronRight } from "lucide-react";
import { useFileSystemStore, getPath, ROOT_ID } from "@/lib/file-system/store";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function Toolbar() {
  const tree = useFileSystemStore((s) => s.tree);
  const currentFolderId = useFileSystemStore((s) => s.currentFolderId);
  const selectedId = useFileSystemStore((s) => s.selectedId);
  const search = useFileSystemStore((s) => s.search);
  const view = useFileSystemStore((s) => s.view);
  const setSearch = useFileSystemStore((s) => s.setSearch);
  const setView = useFileSystemStore((s) => s.setView);
  const setCurrentFolder = useFileSystemStore((s) => s.setCurrentFolder);
  const createFolder = useFileSystemStore((s) => s.createFolder);
  const rename = useFileSystemStore((s) => s.rename);
  const remove = useFileSystemStore((s) => s.remove);

  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [renOpen, setRenOpen] = useState(false);
  const [renName, setRenName] = useState("");

  const path = getPath(tree, currentFolderId);
  const target = selectedId ? tree[selectedId] : null;

  const submitNew = () => {
    createFolder(currentFolderId, newName || "Nova pasta");
    setNewOpen(false);
    setNewName("");
  };
  const submitRen = () => {
    if (target) rename(target.id, renName);
    setRenOpen(false);
  };

  return (
    <div className="flex flex-col gap-2 border-b border-neutral-200 bg-white px-4 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar em toda a rede…"
            className="pl-8"
          />
        </div>
        <Button
          size="sm"
          onClick={() => setNewOpen(true)}
          style={{ background: "#C5A04C", color: "#0A0A0A" }}
        >
          <FolderPlus className="mr-1.5 h-4 w-4" /> Nova pasta
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!target || target.id === ROOT_ID}
          onClick={() => {
            if (target) {
              setRenName(target.name);
              setRenOpen(true);
            }
          }}
        >
          <Pencil className="mr-1.5 h-4 w-4" /> Renomear
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!target || target.id === ROOT_ID}
          onClick={() => target && remove(target.id)}
        >
          <Trash2 className="mr-1.5 h-4 w-4" /> Excluir
        </Button>
        <div className="ml-auto flex items-center rounded-md border border-neutral-200 p-0.5">
          <button
            type="button"
            onClick={() => setView("list")}
            className={`rounded p-1.5 ${view === "list" ? "bg-neutral-100 text-neutral-900" : "text-neutral-500"}`}
            aria-label="Lista"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setView("grid")}
            className={`rounded p-1.5 ${view === "grid" ? "bg-neutral-100 text-neutral-900" : "text-neutral-500"}`}
            aria-label="Grade"
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      <nav className="flex flex-wrap items-center gap-1 text-xs text-neutral-600">
        <button
          onClick={() => setCurrentFolder(ROOT_ID)}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 hover:bg-neutral-100"
        >
          <Home className="h-3.5 w-3.5" />
        </button>
        {path.slice(1).map((n, i) => (
          <div key={n.id} className="flex items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5 text-neutral-400" />
            <button
              onClick={() => setCurrentFolder(n.id)}
              className={`rounded px-1.5 py-0.5 hover:bg-neutral-100 ${
                i === path.length - 2 ? "font-medium text-neutral-900" : ""
              }`}
            >
              {n.name}
            </button>
          </div>
        ))}
      </nav>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova pasta</DialogTitle>
          </DialogHeader>
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome da pasta"
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && submitNew()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewOpen(false)}>Cancelar</Button>
            <Button onClick={submitNew} style={{ background: "#C5A04C", color: "#0A0A0A" }}>Criar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={renOpen} onOpenChange={setRenOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renomear</DialogTitle>
          </DialogHeader>
          <Input
            value={renName}
            onChange={(e) => setRenName(e.target.value)}
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && submitRen()}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenOpen(false)}>Cancelar</Button>
            <Button onClick={submitRen} style={{ background: "#C5A04C", color: "#0A0A0A" }}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
