import { Folder, FileText, FileSpreadsheet, FileImage, File, FileType } from "lucide-react";
import type { FileKind } from "@/lib/file-system/types";

export function KindIcon({ kind, className = "h-4 w-4" }: { kind: FileKind; className?: string }) {
  switch (kind) {
    case "folder":
      return <Folder className={className} style={{ color: "#C5A04C" }} />;
    case "pdf":
      return <FileType className={className} style={{ color: "#DC2626" }} />;
    case "doc":
      return <FileText className={className} style={{ color: "#2563EB" }} />;
    case "sheet":
      return <FileSpreadsheet className={className} style={{ color: "#059669" }} />;
    case "image":
      return <FileImage className={className} style={{ color: "#9333EA" }} />;
    case "text":
      return <FileText className={className} style={{ color: "#64748B" }} />;
    default:
      return <File className={className} style={{ color: "#64748B" }} />;
  }
}

export function formatSize(bytes?: number): string {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}
