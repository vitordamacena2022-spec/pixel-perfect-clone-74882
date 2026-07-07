import { useFileSystemStore } from "@/lib/file-system/store";
import { KindIcon, formatSize, formatDate } from "./icons";

const kindLabel: Record<string, string> = {
  folder: "Pasta",
  pdf: "PDF",
  doc: "Documento",
  sheet: "Planilha",
  image: "Imagem",
  text: "Texto",
  file: "Arquivo",
};

export function PreviewPane() {
  const tree = useFileSystemStore((s) => s.tree);
  const selectedId = useFileSystemStore((s) => s.selectedId);
  const currentFolderId = useFileSystemStore((s) => s.currentFolderId);

  const node = selectedId ? tree[selectedId] : tree[currentFolderId];
  if (!node) {
    return (
      <aside className="h-full border-l border-neutral-200 bg-white p-4 text-sm text-neutral-500">
        Selecione um item para pré-visualizar.
      </aside>
    );
  }

  return (
    <aside className="flex h-full flex-col overflow-y-auto border-l border-neutral-200 bg-white">
      <div className="border-b border-neutral-200 p-4">
        <div className="mb-2 flex items-center gap-2">
          <KindIcon kind={node.kind} className="h-6 w-6" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-neutral-900">{node.name}</div>
            <div className="text-xs text-neutral-500">{kindLabel[node.kind] ?? node.kind}</div>
          </div>
        </div>
      </div>

      <div className="flex-1 p-4">
        {node.kind === "image" && node.imageUrl ? (
          <img
            src={node.imageUrl}
            alt={node.name}
            className="w-full rounded-md border border-neutral-200 object-cover"
          />
        ) : node.kind === "text" && node.textContent ? (
          <pre className="whitespace-pre-wrap rounded-md bg-neutral-50 p-3 text-xs text-neutral-700">
            {node.textContent}
          </pre>
        ) : node.kind === "folder" ? (
          <div className="rounded-md bg-neutral-50 p-3 text-xs text-neutral-600">
            {node.children?.length ?? 0} item(ns)
          </div>
        ) : (
          <div className="rounded-md bg-neutral-50 p-6 text-center text-xs text-neutral-500">
            Pré-visualização indisponível
          </div>
        )}
      </div>

      <div className="border-t border-neutral-200 p-4 text-xs">
        <dl className="space-y-2">
          <div className="flex justify-between">
            <dt className="text-neutral-500">Tipo</dt>
            <dd className="text-neutral-800">{kindLabel[node.kind] ?? node.kind}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-neutral-500">Tamanho</dt>
            <dd className="text-neutral-800">{node.kind === "folder" ? "—" : formatSize(node.size)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-neutral-500">Modificado</dt>
            <dd className="text-neutral-800">{formatDate(node.modified)}</dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
