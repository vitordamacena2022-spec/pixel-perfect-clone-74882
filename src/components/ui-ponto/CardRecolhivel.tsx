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
 * Usa tokens do tema (var(--surface), var(--line), var(--ink), var(--ink-soft))
 * para respeitar claro/escuro automaticamente.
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
      className={cn("overflow-hidden rounded-xl border shadow-sm", className)}
      style={{
        background: "var(--surface)",
        borderColor: tone === "primary" ? "color-mix(in srgb, var(--accent) 40%, var(--line))" : "var(--line)",
      }}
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
              "h-4 w-4 shrink-0 transition-transform duration-150 motion-reduce:transition-none",
              isOpen ? "rotate-0" : "-rotate-90",
            )}
            style={{ color: "var(--ink-soft)" }}
          />
          <div className="min-w-0 flex-1">
            <div
              className="truncate text-base"
              style={{ fontFamily: "'Fraunces', ui-serif, Georgia, serif", color: "var(--ink)" }}
            >
              {titulo}
            </div>
            {resumo && !isOpen ? (
              <div className="truncate text-xs" style={{ color: "var(--ink-soft)" }}>{resumo}</div>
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
          <div className="px-4 py-4" style={{ borderTop: "1px solid var(--line)" }}>{children}</div>
        </div>
      </div>
    </section>
  );
}
