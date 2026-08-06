import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { LanguageSwitcher } from "@/components/language-switcher";
import { FeedbackLink } from "@/components/feedback-dialog";
import { useT } from "@/lib/i18n";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-label="Listed plus"
      className={`font-display text-3xl tracking-tight ${className}`}
    >
      Listed
      <sup aria-hidden="true" className="ml-0.5 align-super text-[0.38em] leading-none">
        +
      </sup>
    </span>
  );
}

export function SiteHeader({
  email,
  containerClassName = "mx-auto max-w-6xl px-5",
}: {
  email?: string | null | undefined;
  containerClassName?: string;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const t = useT();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
      <div className={`${containerClassName} flex items-center justify-between py-4`}>
        <Link to={email ? "/lists" : "/"} className="flex items-baseline gap-2">
          <Wordmark />
          <span className="label-caps hidden text-[0.86rem] text-muted-foreground sm:inline">
            {t("common.tagline")}
          </span>
        </Link>

        <div className="flex items-center gap-4">
          <LanguageSwitcher />
          <FeedbackLink />
          {email ? (
            <>
              <span className="hidden text-sm text-muted-foreground sm:inline">{email}</span>
              <button
                onClick={signOut}
                className="label-caps text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("common.signOut")}
              </button>
            </>
          ) : (
            <Link to="/auth" className="label-caps transition-opacity hover:opacity-60">
              {t("common.signIn")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
