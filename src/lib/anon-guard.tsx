import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { setPendingShare } from "@/lib/anon-session";
import { useT } from "@/lib/i18n";

type PromptReason = "share" | "home";

type AnonGuardValue = {
  /** True when the signed-in user is anonymous and owns at least one item. */
  hasUnsavedWork: boolean;
  /** Opens the account-creation prompt for the given trigger. */
  openPrompt: (reason: PromptReason, listId?: string) => void;
};

const AnonGuardContext = createContext<AnonGuardValue>({
  hasUnsavedWork: false,
  openPrompt: () => {},
});

export function useAnonGuard() {
  return useContext(AnonGuardContext);
}

export function AnonGuardProvider({ children }: { children: ReactNode }) {
  const t = useT();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState<{ reason: PromptReason; listId?: string } | null>(null);

  const status = useQuery({
    queryKey: ["anon-unsaved-work"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user?.is_anonymous) return false;
      const { count } = await supabase
        .from("list_items")
        .select("id", { count: "exact", head: true });
      return (count ?? 0) > 0;
    },
    refetchOnWindowFocus: false,
  });

  const hasUnsavedWork = status.data === true;

  // Best-effort native safeguard for tab closes and browser back/forward.
  useEffect(() => {
    if (!hasUnsavedWork) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
      return "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedWork]);

  const openPrompt = useCallback((reason: PromptReason, listId?: string) => {
    setPrompt(listId ? { reason, listId } : { reason });
  }, []);

  const value = useMemo(() => ({ hasUnsavedWork, openPrompt }), [hasUnsavedWork, openPrompt]);

  function close() {
    setPrompt(null);
  }

  function createAccount() {
    if (prompt?.reason === "share" && prompt.listId) setPendingShare(prompt.listId);
    setPrompt(null);
    navigate({ to: "/auth", search: { mode: "signup" as const } });
  }

  function leaveWithoutSaving() {
    const reason = prompt?.reason;
    setPrompt(null);
    if (reason === "home") navigate({ to: "/" });
  }

  return (
    <AnonGuardContext.Provider value={value}>
      {children}
      {prompt ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("anon.prompt.title")}
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 px-5"
        >
          <div className="relative w-full max-w-md border border-border bg-background p-8">
            <button
              onClick={close}
              aria-label={t("anon.prompt.close")}
              className="absolute right-4 top-4 p-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="font-display text-3xl leading-tight">{t("anon.prompt.title")}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {t("anon.prompt.body")}
            </p>
            <button
              onClick={createAccount}
              className="label-caps mt-8 w-full bg-primary px-6 py-4 text-primary-foreground transition-opacity hover:opacity-85"
            >
              {t("anon.prompt.create")}
            </button>
            <div className="mt-5 flex items-center justify-between gap-4">
              <button
                onClick={leaveWithoutSaving}
                className="text-xs text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
              >
                {t("anon.prompt.leave")}
              </button>
              <button
                onClick={close}
                className="text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("anon.prompt.notNow")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AnonGuardContext.Provider>
  );
}
