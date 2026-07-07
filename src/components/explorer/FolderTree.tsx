import { ChevronRight, ChevronDown } from "lucide-react";
import { useFileSystemStore, ROOT_ID } from "@/lib/file-system/store";
import { KindIcon } from "./icons";

interface NodeRowProps {
  id: string;
  depth: number;
}

function NodeRow({ id, depth }: NodeRowProps) {
  const node = useFileSystemStore((s) => s.tree[id]);
  const expanded = useFileSystemStore((s) => s.expanded[id]);
  const currentFolderId = useFileSystemStore((s) => s.currentFolderId);
  const toggleExpanded = useFileSystemStore((s) => s.toggleExpanded);
  const setCurrentFolder = useFileSystemStore((s) => s.setCurrentFolder);

  if (!node || node.kind !== "folder") return null;
  const childFolders = (node.children ?? [])
    .map((cid) => useFileSystemStore.getState().tree[cid])
    .filter((n) => n?.kind === "folder");

  const isActive = currentFolderId === id;
  const hasChildren = childFolders.length > 0;

  return (
    <div>
      <button
        type="button"
        onClick={() => setCurrentFolder(id)}
        onDoubleClick={() => toggleExpanded(id)}
        className={`flex w-full items-center gap-1 rounded-md px-1.5 py-1 text-left text-sm transition-colors hover:bg-[#F8F3E6] ${
          isActive ? "bg-[#F8F3E6] font-medium text-[#8A6D2B]" : "text-neutral-700"
        }`}
        style={{ paddingLeft: 6 + depth * 12 }}
      >
        <span
          className="flex h-4 w-4 shrink-0 items-center justify-center"
          onClick={(e) => {
            e.stopPropagation();
            if (hasChildren) toggleExpanded(id);
          }}
        >
          {hasChildren ? (
            expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />
          ) : null}
        </span>
        <KindIcon kind={node.kind} />
        <span className="truncate">{node.name}</span>
      </button>
      {expanded && hasChildren && (
        <div>
          {childFolders.map((c) => (
            <NodeRow key={c.id} id={c.id} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function FolderTree() {
  return (
    <aside className="h-full overflow-y-auto border-r border-neutral-200 bg-white p-2">
      <div className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
        Pastas
      </div>
      <NodeRow id={ROOT_ID} depth={0} />
    </aside>
  );
}
