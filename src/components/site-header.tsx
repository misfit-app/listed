import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display text-2xl tracking-tight lowercase ${className}`}>
      misfit
    </span>
  );
}

export function SiteHeader({ email }: { email?: string | null | undefined }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <Link to={email ? "/lists" : "/"} className="flex items-baseline gap-2">
          <Wordmark />
          <span className="label-caps hidden text-muted-foreground sm:inline">
            shopping lists
          </span>
        </Link>
        {email ? (
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-muted-foreground sm:inline">{email}</span>
            <button
              onClick={signOut}
              className="label-caps text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign out
            </button>
          </div>
        ) : (
          <Link to="/auth" className="label-caps transition-opacity hover:opacity-60">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
