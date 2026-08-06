import { useEffect, useRef, useState } from "react";
import { Share, Plus, Smartphone } from "lucide-react";
import { getPlatform } from "@/lib/platform";
import {
  INSTALL_TRIGGER_EVENT,
  isInstallPromptEligible,
  markInstallPromptDismissed,
} from "@/lib/install-prompt";
import { useT } from "@/lib/i18n";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: string }>;
};

export function InstallPrompt() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [platform, setPlatform] = useState<"android" | "ios" | "other">("other");
  const deferred = useRef<BeforeInstallPromptEvent | null>(null);
  const shownThisSession = useRef(false);

  useEffect(() => {
    setPlatform(getPlatform());

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferred.current = event as BeforeInstallPromptEvent;
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);

    const onTrigger = () => {
      if (shownThisSession.current) return;
      if (!isInstallPromptEligible()) return;
      // Android without a captured event can't install — don't show a dead prompt.
      if (getPlatform() === "android" && !deferred.current) return;
      shownThisSession.current = true;
      setOpen(true);
    };
    window.addEventListener(INSTALL_TRIGGER_EVENT, onTrigger);

    const onInstalled = () => setOpen(false);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener(INSTALL_TRIGGER_EVENT, onTrigger);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!open) return null;

  function dismiss() {
    markInstallPromptDismissed();
    setOpen(false);
  }

  async function install() {
    const event = deferred.current;
    if (!event) return dismiss();
    try {
      await event.prompt();
    } catch {
      /* user closed the native sheet */
    }
    deferred.current = null;
    setOpen(false);
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-4 pb-5">
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-background p-5 shadow-lg">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-border">
            <Smartphone className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xl tracking-tight">{t("install.title")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t("install.benefit")}</p>
          </div>
        </div>

        {platform === "ios" ? (
          <>
            <ol className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <span className="label-caps text-foreground">1.</span>
                <Share className="size-4 shrink-0" aria-hidden="true" />
                <span>{t("install.ios.step1")}</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="label-caps text-foreground">2.</span>
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                <span>{t("install.ios.step2")}</span>
              </li>
            </ol>
            <div className="mt-5 flex justify-end">
              <button onClick={dismiss} className="label-caps hover:opacity-60">
                {t("install.gotIt")}
              </button>
            </div>
          </>
        ) : (
          <div className="mt-5 flex items-center justify-end gap-4">
            <button onClick={dismiss} className="label-caps text-muted-foreground hover:opacity-60">
              {t("install.later")}
            </button>
            <button
              onClick={install}
              className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              {t("install.add")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
