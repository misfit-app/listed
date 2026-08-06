import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { isInAppBrowser } from "@/lib/platform";
import { useT } from "@/lib/i18n";

const SESSION_KEY = "listed.inapp.dismissed";

export function InAppBrowserBanner() {
  const t = useT();
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isInAppBrowser()) return;
    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === "1") return;
    } catch {
      /* storage unavailable */
    }
    setVisible(true);
  }, []);

  if (!visible) return null;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked in some webviews */
    }
  }

  function dismiss() {
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* storage unavailable */
    }
    setVisible(false);
  }

  return (
    <div className="border-b border-border bg-muted/60">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-2">
        <p className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
          {t("inAppBrowser.message")}
        </p>
        <button onClick={copyLink} className="label-caps shrink-0 hover:opacity-60">
          {copied ? t("inAppBrowser.copied") : t("inAppBrowser.copy")}
        </button>
        <button
          onClick={dismiss}
          aria-label={t("inAppBrowser.dismiss")}
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
