import { ReactNode, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  titulo: ReactNode;
  resumo?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (v: boolean) => void;
  acoesCabecalho?: ReactNode;
  className?: string;
  tone?: "default" | "primary";
};

/**
 * Card recolhível padrão do sistema (progressive disclosure).
 * Cabeçalho: título em serifa + resumo de 1 linha + chevron.
 * Respeita prefers-reduced-motion via classe motion-safe.
 */
export function CardRecolhivel({
  titulo,
  resumo,
  children,
  defaultOpen = false,
  open,
  onOpenChange,
  acoesCabecalho,
  className,
  tone = "default",
}: Props) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const toggle = () => {
    const next = !isOpen;
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border bg-white shadow-sm",
        tone === "primary" ? "border-[#C5A04C]/40" : "border-neutral-200",
        className,
      )}
    >
      <header className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-neutral-500 transition-transform duration-150 motion-reduce:transition-none",
              isOpen ? "rotate-0" : "-rotate-90",
            )}
          />
          <div className="min-w-0 flex-1">
            <div
              className="truncate text-base text-neutral-900"
              style={{ fontFamily: "'Fraunces', ui-serif, Georgia, serif" }}
            >
              {titulo}
            </div>
            {resumo && !isOpen ? (
              <div className="truncate text-xs text-neutral-500">{resumo}</div>
            ) : null}
          </div>
        </button>
        {acoesCabecalho ? <div className="shrink-0">{acoesCabecalho}</div> : null}
      </header>
      <div
        className={cn(
          "grid transition-all duration-200 ease-out motion-reduce:transition-none",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="border-t border-neutral-100 px-4 py-4">{children}</div>
        </div>
      </div>
    </section>
  );
}
