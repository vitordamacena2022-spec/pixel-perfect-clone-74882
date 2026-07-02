import { createFileRoute } from "@tanstack/react-router";
import PontoApp from "@/components/PontoApp";

export const Route = createFileRoute("/_authenticated/")({
  component: Home,
});

function Home() {
  const { user } = Route.useRouteContext();
  return <PontoApp userEmail={user.email || ""} />;
}
