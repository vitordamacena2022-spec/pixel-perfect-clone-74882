import { create } from "zustand";
import type { FsNode, FsTree } from "./types";
import { buildMockTree, ROOT_ID } from "./mock-data";

export { ROOT_ID };

export type ViewMode = "list" | "grid";

interface State {
  tree: FsTree;
  currentFolderId: string;
  selectedId: string | null;
  expanded: Record<string, boolean>;
  search: string;
  view: ViewMode;

  setCurrentFolder: (id: string) => void;
  setSelected: (id: string | null) => void;
  toggleExpanded: (id: string) => void;
  setSearch: (q: string) => void;
  setView: (v: ViewMode) => void;

  createFolder: (parentId: string, name: string) => void;
  rename: (id: string, name: string) => void;
  remove: (id: string) => void;
  move: (id: string, newParentId: string) => void;
}

let uid = 1000;
const newId = () => `n-${++uid}`;

function isDescendant(tree: FsTree, ancestorId: string, nodeId: string): boolean {
  let cur: string | null = nodeId;
  while (cur) {
    if (cur === ancestorId) return true;
    cur = tree[cur]?.parentId ?? null;
  }
  return false;
}

export const useFileSystemStore = create<State>((set) => ({
  tree: buildMockTree(),
  currentFolderId: ROOT_ID,
  selectedId: null,
  expanded: { [ROOT_ID]: true },
  search: "",
  view: "list",

  setCurrentFolder: (id) => set({ currentFolderId: id, selectedId: null }),
  setSelected: (id) => set({ selectedId: id }),
  toggleExpanded: (id) =>
    set((s) => ({ expanded: { ...s.expanded, [id]: !s.expanded[id] } })),
  setSearch: (q) => set({ search: q }),
  setView: (v) => set({ view: v }),

  createFolder: (parentId, name) =>
    set((s) => {
      const parent = s.tree[parentId];
      if (!parent || parent.kind !== "folder") return s;
      const node: FsNode = {
        id: newId(),
        name: name.trim() || "Nova pasta",
        kind: "folder",
        parentId,
        modified: new Date().toISOString(),
        children: [],
      };
      return {
        tree: {
          ...s.tree,
          [node.id]: node,
          [parentId]: { ...parent, children: [...(parent.children ?? []), node.id] },
        },
      };
    }),

  rename: (id, name) =>
    set((s) => {
      const n = s.tree[id];
      if (!n || id === ROOT_ID) return s;
      return { tree: { ...s.tree, [id]: { ...n, name: name.trim() || n.name, modified: new Date().toISOString() } } };
    }),

  remove: (id) =>
    set((s) => {
      if (id === ROOT_ID) return s;
      const n = s.tree[id];
      if (!n) return s;
      const tree = { ...s.tree };
      const toDelete = new Set<string>();
      const walk = (nid: string) => {
        toDelete.add(nid);
        const nd = tree[nid];
        nd?.children?.forEach(walk);
      };
      walk(id);
      const parent = n.parentId ? tree[n.parentId] : null;
      if (parent) {
        tree[parent.id] = { ...parent, children: parent.children?.filter((c) => c !== id) };
      }
      toDelete.forEach((d) => delete tree[d]);
      const currentFolderId = toDelete.has(s.currentFolderId) ? ROOT_ID : s.currentFolderId;
      const selectedId = s.selectedId && toDelete.has(s.selectedId) ? null : s.selectedId;
      return { tree, currentFolderId, selectedId };
    }),

  move: (id, newParentId) =>
    set((s) => {
      const n = s.tree[id];
      const target = s.tree[newParentId];
      if (!n || !target || target.kind !== "folder" || id === ROOT_ID) return s;
      if (n.parentId === newParentId) return s;
      if (isDescendant(s.tree, id, newParentId)) return s;
      const tree = { ...s.tree };
      if (n.parentId) {
        const p = tree[n.parentId];
        tree[p.id] = { ...p, children: p.children?.filter((c) => c !== id) };
      }
      tree[newParentId] = { ...target, children: [...(target.children ?? []), id] };
      tree[id] = { ...n, parentId: newParentId, modified: new Date().toISOString() };
      return { tree };
    }),
}));

export function getPath(tree: FsTree, id: string): FsNode[] {
  const path: FsNode[] = [];
  let cur: string | null = id;
  while (cur) {
    const n: FsNode | undefined = tree[cur];
    if (!n) break;
    path.unshift(n);
    cur = n.parentId;
  }
  return path;
}

export function searchTree(tree: FsTree, q: string): FsNode[] {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  return Object.values(tree).filter(
    (n) => n.id !== ROOT_ID && n.name.toLowerCase().includes(term),
  );
}
