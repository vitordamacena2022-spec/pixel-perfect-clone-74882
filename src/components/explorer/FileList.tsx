import { useState } from "react";
import { useFileSystemStore, getPath, searchTree, ROOT_ID } from "@/lib/file-system/store";
import type { FsNode } from "@/lib/file-system/types";
import { KindIcon, formatSize, formatDate } from "./icons";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function FileList() {
  const tree = useFileSystemStore((s) => s.tree);
  const currentFolderId = useFileSystemStore((s) => s.currentFolderId);
  const selectedId = useFileSystemStore((s) => s.selectedId);
  const search = useFileSystemStore((s) => s.search);
  const view = useFileSystemStore((s) => s.view);
  const setCurrentFolder = useFileSystemStore((s) => s.setCurrentFolder);
  const setSelected = useFileSystemStore((s) => s.setSelected);
  const rename = useFileSystemStore((s) => s.rename);
  const remove = useFileSystemStore((s) => s.remove);
  const move = useFileSystemStore((s) => s.move);

  const [renameTarget, setRenameTarget] = useState<FsNode | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const currentFolder = tree[currentFolderId];
  const items: FsNode[] = search.trim()
    ? searchTree(tree, search)
    : (currentFolder?.children ?? []).map((id) => tree[id]).filter(Boolean);

  const sorted = [...items].sort((a, b) => {
    if (a.kind === "folder" && b.kind !== "folder") return -1;
    if (a.kind !== "folder" && b.kind === "folder") return 1;
    return a.name.localeCompare(b.name);
  });

  const openItem = (n: FsNode) => {
    if (n.kind === "folder") setCurrentFolder(n.id);
    else setSelected(n.id);
  };

  const openRename = (n: FsNode) => {
    setRenameTarget(n);
    setRenameValue(n.name);
  };

  const folderChoices = Object.values(tree).filter((n) => n.kind === "folder" && n.id !== ROOT_ID);

  return (
    <section className="flex h-full flex-col overflow-hidden bg-neutral-50">
      {search.trim() && (
        <div className="border-b border-neutral-200 bg-[#F8F3E6] px-4 py-2 text-xs text-[#8A6D2B]">
          {sorted.length} resultado(s) para "{search}"
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {sorted.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-neutral-500">
            Pasta vazia
          </div>
        ) : view === "list" ? (
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-neutral-100 text-xs uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Nome</th>
                <th className="px-4 py-2 text-left font-medium">Modificado</th>
                <th className="px-4 py-2 text-right font-medium">Tamanho</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((n) => (
                <ContextMenu key={n.id}>
                  <ContextMenuTrigger asChild>
                    <tr
                      onClick={() => setSelected(n.id)}
                      onDoubleClick={() => openItem(n)}
                      className={`cursor-pointer border-b border-neutral-100 hover:bg-white ${
                        selectedId === n.id ? "bg-[#F8F3E6]" : ""
                      }`}
                    >
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <KindIcon kind={n.kind} />
                          <span className="truncate">{n.name}</span>
                          {search.trim() && (
                            <span className="ml-2 truncate text-xs text-neutral-400">
                              {getPath(tree, n.parentId ?? ROOT_ID).map((p) => p.name).join(" / ")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2 text-neutral-600">{formatDate(n.modified)}</td>
                      <td className="px-4 py-2 text-right text-neutral-600">{n.kind === "folder" ? "—" : formatSize(n.size)}</td>
                    </tr>
                  </ContextMenuTrigger>
                  <ContextMenuContent>
                    <ContextMenuItem onClick={() => openItem(n)}>Abrir</ContextMenuItem>
                    <ContextMenuItem onClick={() => openRename(n)}>Renomear</ContextMenuItem>
                    <ContextMenuSub>
                      <ContextMenuSubTrigger>Mover para</ContextMenuSubTrigger>
                      <ContextMenuSubContent className="max-h-64 overflow-y-auto">
                        <ContextMenuItem onClick={() => move(n.id, ROOT_ID)}>
                          / (raiz)
                        </ContextMenuItem>
                        {folderChoices
                          .filter((f) => f.id !== n.id && f.id !== n.parentId)
                          .map((f) => (
                            <ContextMenuItem key={f.id} onClick={() => move(n.id, f.id)}>
                              {getPath(tree, f.id).map((p) => p.name).slice(1).join(" / ") || f.name}
                            </ContextMenuItem>
                          ))}
                      </ContextMenuSubContent>
                    </ContextMenuSub>
                    <ContextMenuSeparator />
                    <ContextMenuItem onClick={() => remove(n.id)} className="text-red-600 focus:text-red-600">
                      Excluir
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {sorted.map((n) => (
              <ContextMenu key={n.id}>
                <ContextMenuTrigger asChild>
                  <button
                    onClick={() => setSelected(n.id)}
                    onDoubleClick={() => openItem(n)}
                    className={`flex flex-col items-center gap-2 rounded-lg border p-3 text-center transition-colors hover:bg-white ${
                      selectedId === n.id
                        ? "border-[#C5A04C] bg-[#F8F3E6]"
                        : "border-neutral-200 bg-white/60"
                    }`}
                  >
                    <KindIcon kind={n.kind} className="h-10 w-10" />
                    <span className="line-clamp-2 text-xs">{n.name}</span>
                  </button>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuItem onClick={() => openItem(n)}>Abrir</ContextMenuItem>
                  <ContextMenuItem onClick={() => openRename(n)}>Renomear</ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem onClick={() => remove(n.id)} className="text-red-600 focus:text-red-600">
                    Excluir
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!renameTarget} onOpenChange={(o) => !o && setRenameTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renomear</DialogTitle>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter" && renameTarget) {
                rename(renameTarget.id, renameValue);
                setRenameTarget(null);
              }
            }}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>Cancelar</Button>
            <Button
              onClick={() => {
                if (renameTarget) rename(renameTarget.id, renameValue);
                setRenameTarget(null);
              }}
              style={{ background: "#C5A04C", color: "#0A0A0A" }}
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
