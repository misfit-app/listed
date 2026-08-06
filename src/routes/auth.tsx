import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/site-header";
import { LanguageSwitcher } from "@/components/language-switcher";
import { FeedbackLink } from "@/components/feedback-dialog";
import { useT } from "@/lib/i18n";
import { triggerInstallPrompt } from "@/lib/install-prompt";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Listed" },
      {
        name: "description",
        content: "Sign in to Listed to build and share your fashion shopping lists.",
      },
      { property: "og:title", content: "Sign in — Listed" },
      {
        property: "og:description",
        content: "Sign in to Listed to build and share your fashion shopping lists.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { mode?: "signup" } =>
    search["mode"] === "signup" ? { mode: "signup" } : {},
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const t = useT();
  const { mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  const credentials = z.object({
    email: z.string().trim().email(t("auth.errors.email")).max(255),
    password: z.string().min(6, t("auth.errors.password")).max(72),
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/lists", replace: true });
    });
  }, [navigate]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = credentials.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? t("auth.errors.checkDetails"));
      return;
    }

    setPending(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo: `${window.location.origin}/lists` },
        });
        if (error) throw error;
        triggerInstallPrompt();
        if (data.session) {
          navigate({ to: "/lists", replace: true });
        } else {
          setCheckEmail(true);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) throw error;
        navigate({ to: "/lists", replace: true });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("auth.errors.generic"));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
        <div className="mb-10 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-baseline gap-2">
            <Wordmark className="text-3xl" />
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <FeedbackLink />
          </div>
        </div>

        {checkEmail ? (
          <div>
            <h1 className="text-3xl">{t("auth.checkEmailTitle")}</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("auth.checkEmailBody", { email })}
            </p>
          </div>
        ) : (
          <>
            <h1 className="text-4xl leading-tight">
              {mode === "signin" ? t("auth.signInTitle") : t("auth.signUpTitle")}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("auth.subtitle")}
            </p>

            <form onSubmit={handleSubmit} className="mt-10 space-y-6">
              <div>
                <label htmlFor="email" className="label-caps text-muted-foreground">
                  {t("auth.emailLabel")}
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-2 w-full border-b border-input bg-transparent py-2 text-base outline-none transition-colors focus:border-ring"
                  placeholder={t("auth.emailPlaceholder")}
                  required
                />
              </div>
              <div>
                <label htmlFor="password" className="label-caps text-muted-foreground">
                  {t("auth.passwordLabel")}
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="mt-2 w-full border-b border-input bg-transparent py-2 text-base outline-none transition-colors focus:border-ring"
                  placeholder="••••••••"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={pending}
                className="label-caps w-full bg-primary px-6 py-4 text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                {pending
                  ? t("auth.pending")
                  : mode === "signin"
                    ? t("auth.submitSignIn")
                    : t("auth.submitSignUp")}
              </button>
            </form>

            <button
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="mt-8 text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
            >
              {mode === "signin" ? t("auth.toSignUp") : t("auth.toSignIn")}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
