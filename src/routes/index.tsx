import { createFileRoute, redirect } from "@tanstack/react-router";
import PontoApp from "@/components/PontoApp";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      throw redirect({ to: "/login", search: { next: location.href } });
    }
  },
  component: Home,
});

function Home() {
  return <PontoApp userEmail="dev@local" />;
}
