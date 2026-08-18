import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Wordmark } from "@/components/site-header";
import { LanguageSwitcher } from "@/components/language-switcher";
import { FeedbackLink } from "@/components/feedback-dialog";
import { useT } from "@/lib/i18n";
import { triggerInstallPrompt } from "@/lib/install-prompt";
import { takePendingShare } from "@/lib/anon-session";
import { transferAnonymousLists } from "@/lib/anon-transfer.functions";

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
  const transferLists = useServerFn(transferAnonymousLists);
  const [mode, setMode] = useState<"signin" | "signup">(initialMode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [anonListCount, setAnonListCount] = useState(0);
  const [switchWarning, setSwitchWarning] = useState(false);

  const credentials = z.object({
    email: z.string().trim().email(t("auth.errors.email")).max(255),
    password: z.string().min(6, t("auth.errors.password")).max(72),
  });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (cancelled) return;
      if (user && !user.is_anonymous) {
        navigate({ to: "/lists", replace: true });
        return;
      }
      if (user?.is_anonymous) {
        setIsAnonymous(true);
        const { count } = await supabase
          .from("lists")
          .select("id", { count: "exact", head: true });
        if (!cancelled) setAnonListCount(count ?? 0);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  /** Where to go after a successful sign-in / account creation. */
  function goOn() {
    const pendingShare = takePendingShare();
    if (pendingShare) {
      navigate({
        to: "/lists/$listId",
        params: { listId: pendingShare },
        search: { share: true },
        replace: true,
      });
      return;
    }
    navigate({ to: "/lists", replace: true });
  }

  async function completeSignIn(
    parsed: { email: string; password: string },
    reassign: boolean,
  ) {
    const { data: sessionData } = await supabase.auth.getSession();
    const anonToken = sessionData.session?.access_token ?? null;

    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.email,
      password: parsed.password,
    });
    if (error) throw error;

    if (reassign && anonToken) {
      try {
        await transferLists({ data: { anonAccessToken: anonToken } });
        toast.success(t("anon.switch.moved"));
      } catch {
        toast.error(t("anon.switch.moveFailed"));
      }
    }
    goOn();
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = credentials.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? t("auth.errors.checkDetails"));
      return;
    }

    // Signing into a different, existing account while unsaved lists exist.
    if (mode === "signin" && isAnonymous && anonListCount > 0 && !switchWarning) {
      setSwitchWarning(true);
      return;
    }

    setPending(true);
    try {
      if (mode === "signup") {
        if (isAnonymous) {
          // Link an email/password identity to the existing anonymous user so
          // their lists, items and checklist entries carry over unchanged.
          const { error } = await supabase.auth.updateUser({
            email: parsed.data.email,
            password: parsed.data.password,
          });
          if (error) throw error;
          triggerInstallPrompt();
          toast.success(t("anon.upgrade.confirm"));
          goOn();
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo: `${window.location.origin}/lists` },
        });
        if (error) throw error;
        triggerInstallPrompt();
        if (data.session) {
          goOn();
        } else {
          setCheckEmail(true);
        }
      } else {
        await completeSignIn(parsed.data, false);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("auth.errors.generic"));
    } finally {
      setPending(false);
    }
  }

  async function handleSwitchChoice(reassign: boolean) {
    const parsed = credentials.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? t("auth.errors.checkDetails"));
      return;
    }
    setPending(true);
    try {
      await completeSignIn(parsed.data, reassign);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("auth.errors.generic"));
    } finally {
      setPending(false);
      setSwitchWarning(false);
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
        ) : switchWarning ? (
          <div>
            <h1 className="text-4xl leading-tight">{t("anon.switch.title")}</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("anon.switch.body")}
            </p>
            <div className="mt-10 space-y-4">
              <button
                onClick={() => handleSwitchChoice(true)}
                disabled={pending}
                className="label-caps w-full bg-primary px-6 py-4 text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                {t("anon.switch.reassign")}
              </button>
              <button
                onClick={() => handleSwitchChoice(false)}
                disabled={pending}
                className="label-caps w-full border border-border px-6 py-4 transition-colors hover:bg-accent disabled:opacity-50"
              >
                {t("anon.switch.discard")}
              </button>
              <button
                onClick={() => setSwitchWarning(false)}
                className="text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
              >
                {t("anon.switch.back")}
              </button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="text-4xl leading-tight">
              {mode === "signin"
                ? t("auth.signInTitle")
                : isAnonymous
                  ? t("anon.upgrade.title")
                  : t("auth.signUpTitle")}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {mode === "signup" && isAnonymous
                ? t("anon.upgrade.subtitle")
                : t("auth.subtitle")}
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
                    : isAnonymous
                      ? t("anon.upgrade.submit")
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
