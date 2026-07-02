import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import PontoApp from "@/components/PontoApp";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: Home,
});

function Home() {
  const { user } = Route.useRouteContext();
  return <PontoApp userEmail={user.email || ""} />;
}
