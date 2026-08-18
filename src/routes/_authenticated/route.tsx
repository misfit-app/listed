import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ensureAnonymousSession } from "@/lib/anon-session";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user) return { user: data.user };
    // No session yet: anonymous sessions are valid, so create one instead of
    // pushing the visitor through sign-in.
    const anonUser = await ensureAnonymousSession();
    if (!anonUser) throw redirect({ to: "/auth" });
    return { user: anonUser };
  },
  component: () => <Outlet />,
});
