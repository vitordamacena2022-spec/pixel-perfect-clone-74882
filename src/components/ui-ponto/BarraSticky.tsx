import { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  esquerda?: ReactNode;
  direita?: ReactNode;
  className?: string;
};

/**
 * Barra sticky no rodapé do conteúdo para totais + ações primárias.
 * Fica sempre visível durante o scroll da tela.
 */
export function BarraSticky({ esquerda, direita, className }: Props) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-20 -mx-4 mt-4 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-white/80 sm:-mx-6 sm:px-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {esquerda}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">{direita}</div>
      </div>
    </div>
  );
}
