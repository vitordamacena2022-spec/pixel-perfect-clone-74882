import { createFileRoute, redirect } from "@tanstack/react-router";

// A view de Arquivos agora vive dentro do app (sidebar normal, tema global).
// Mantemos /arquivos apenas como atalho retrocompatível redirecionando para o app.
export const Route = createFileRoute("/arquivos")({
  beforeLoad: () => {
    throw redirect({ to: "/", search: { v: "arquivos" } as any });
  },
  component: () => null,
});
