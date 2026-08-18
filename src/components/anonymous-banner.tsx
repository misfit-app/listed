import { Link, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { dismissAnonBanner, isAnonBannerDismissed } from "@/lib/anon-session";
import { useT } from "@/lib/i18n";

/**
 * Informational only: shown while the signed-in user is anonymous and already
 * has a list with items. Dismissible for the session, back on the next visit.
 */
export function AnonymousBanner() {
  const t = useT();
  const location = useLocation();
  const [dismissed, setDismissed] = useState(false);

  const status = useQuery({
    queryKey: ["anon-banner-status"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user?.is_anonymous) return { show: false };
      const { count } = await supabase
        .from("list_items")
        .select("id", { count: "exact", head: true });
      return { show: (count ?? 0) > 0 };
    },
    refetchOnWindowFocus: false,
  });

  const onAuthPage = location.pathname.startsWith("/auth");
  if (onAuthPage || dismissed || isAnonBannerDismissed() || !status.data?.show) return null;

  return (
    <div className="border-b border-border bg-accent/60">
      <div className="mx-auto flex max-w-5xl items-start justify-between gap-4 px-5 py-3">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t("anon.banner.body")}{" "}
          <Link
            to="/auth"
            search={{ mode: "signup" as const }}
            className="text-foreground underline decoration-border underline-offset-4"
          >
            {t("anon.banner.cta")}
          </Link>
        </p>
        <button
          onClick={() => {
            dismissAnonBanner();
            setDismissed(true);
          }}
          aria-label={t("anon.banner.dismiss")}
          className="shrink-0 p-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
