import { ReactNode } from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  icone?: LucideIcon;
  titulo: ReactNode;
  descricao?: ReactNode;
  acao?: ReactNode;
  className?: string;
};

export function EstadoVazio({ icone: Icone, titulo, descricao, acao, className }: Props) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-neutral-200 bg-neutral-50/40 px-6 py-10 text-center",
        className,
      )}
    >
      {Icone ? (
        <div className="grid h-12 w-12 place-items-center rounded-full bg-[#F8F3E6] text-[#8A6D2B]">
          <Icone className="h-5 w-5" />
        </div>
      ) : null}
      <div
        className="text-lg text-neutral-900"
        style={{ fontFamily: "'Fraunces', ui-serif, Georgia, serif" }}
      >
        {titulo}
      </div>
      {descricao ? (
        <p className="max-w-sm text-sm text-neutral-500">{descricao}</p>
      ) : null}
      {acao ? <div className="mt-1">{acao}</div> : null}
    </div>
  );
}
