import { ReactNode } from "react";
import { Check, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  label: ReactNode;
  valor: ReactNode;
  onEditar?: () => void;
  concluido?: boolean;
  className?: string;
};

/**
 * Linha "✓ label · valor · [editar]" para etapas já concluídas de um fluxo.
 */
export function PassoResumo({ label, valor, onEditar, concluido = true, className }: Props) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-neutral-200 bg-neutral-50/60 px-3 py-2 text-sm",
        className,
      )}
    >
      <span
        className={cn(
          "grid h-5 w-5 shrink-0 place-items-center rounded-full",
          concluido ? "bg-[#C5A04C] text-[#0A0A0A]" : "bg-neutral-200 text-neutral-500",
        )}
        aria-hidden
      >
        <Check className="h-3 w-3" />
      </span>
      <span className="text-xs uppercase tracking-wide text-neutral-500">{label}</span>
      <span className="min-w-0 flex-1 truncate text-neutral-900">{valor}</span>
      {onEditar ? (
        <button
          type="button"
          onClick={onEditar}
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-neutral-300 bg-white px-2 py-1 text-xs text-neutral-700 hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-[#C5A04C]"
        >
          <Pencil className="h-3 w-3" /> Editar
        </button>
      ) : null}
    </div>
  );
}
