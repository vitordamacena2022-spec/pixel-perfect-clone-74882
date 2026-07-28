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
      // O fundo e a borda vêm dos tokens, não de cores fixas do Tailwind: com
      // `bg-white/95` a barra continuava branca no tema escuro enquanto o texto
      // dentro dela usava a tinta clara, e os rótulos sumiam. `--bg-a` é o
      // translúcido de fundo que já existe nos dois temas.
      style={{ background: "var(--bg-a)", borderColor: "var(--line)" }}
      className={cn(
        "sticky bottom-0 z-20 -mx-4 mt-4 border-t px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6",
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
