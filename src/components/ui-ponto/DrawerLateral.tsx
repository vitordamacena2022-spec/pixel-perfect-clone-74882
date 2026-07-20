import { ReactNode } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from "@/components/ui/sheet";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  titulo: ReactNode;
  descricao?: ReactNode;
  children: ReactNode;
  rodape?: ReactNode;
  largura?: "sm" | "md" | "lg";
};

/**
 * Drawer lateral padrão para "+ Novo X" e edição contextual.
 * Sobre shadcn Sheet, com rodapé sticky para ações primárias.
 */
export function DrawerLateral({
  open,
  onOpenChange,
  titulo,
  descricao,
  children,
  rodape,
  largura = "md",
}: Props) {
  const larguraCls =
    largura === "sm" ? "sm:max-w-sm" : largura === "lg" ? "sm:max-w-2xl" : "sm:max-w-lg";
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className={`flex w-full flex-col gap-0 p-0 ${larguraCls}`}>
        <SheetHeader className="border-b border-neutral-200 px-5 py-4">
          <SheetTitle
            className="text-lg"
            style={{ fontFamily: "'Fraunces', ui-serif, Georgia, serif" }}
          >
            {titulo}
          </SheetTitle>
          {descricao ? (
            <SheetDescription className="text-xs">{descricao}</SheetDescription>
          ) : null}
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {rodape ? (
          <SheetFooter className="border-t border-neutral-200 bg-neutral-50/60 px-5 py-3">
            {rodape}
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
