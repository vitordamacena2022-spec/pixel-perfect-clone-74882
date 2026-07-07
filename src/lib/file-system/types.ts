export type FileKind = "folder" | "pdf" | "doc" | "sheet" | "image" | "text" | "file";

export interface FsNode {
  id: string;
  name: string;
  kind: FileKind;
  parentId: string | null;
  size?: number;
  modified: string;
  children?: string[];
  textContent?: string;
  imageUrl?: string;
}

export type FsTree = Record<string, FsNode>;
