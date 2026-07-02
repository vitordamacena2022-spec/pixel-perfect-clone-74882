import { createFileRoute } from "@tanstack/react-router";
import PontoApp from "@/components/PontoApp";

export const Route = createFileRoute("/")({
  ssr: false,
  component: Home,
});

function Home() {
  return <PontoApp userEmail="dev@local" />;
}
