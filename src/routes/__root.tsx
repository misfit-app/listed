import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { supabase } from "@/integrations/supabase/client";
import { I18nProvider, useT } from "@/lib/i18n";
import { Wordmark } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { registerServiceWorker } from "@/lib/pwa";
import { InstallPrompt } from "@/components/install-prompt";
import { InAppBrowserBanner } from "@/components/in-app-browser-banner";
import { AnonymousBanner } from "@/components/anonymous-banner";
import { ensureAnonymousSession } from "@/lib/anon-session";
import { AnonGuardProvider } from "@/lib/anon-guard";



function NotFoundComponent() {
  const t = useT();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Wordmark className="text-3xl" />
      <p className="label-caps mt-8 text-muted-foreground">404</p>
      <h1 className="mt-4 text-4xl sm:text-5xl">{t("notFound.title")}</h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {t("notFound.body")}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
        <Link to="/" className="label-caps bg-primary px-7 py-4 text-primary-foreground">
          {t("notFound.home")}
        </Link>
        <Link
          to="/lists"
          className="label-caps text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
        >
          {t("notFound.lists")}
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Listed — fashion shopping lists you can share" },
      {
        name: "description",
        content:
          "Save product links from any fashion store into named lists. See each piece's image and price, keep a running total, and share read-only.",
      },
      { property: "og:title", content: "Listed — fashion shopping lists you can share" },
      {
        property: "og:description",
        content: "Save product links from any fashion store into named lists. See each piece's image and price, keep a running total, and share read-only.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Listed" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Listed — fashion shopping lists you can share" },
      { name: "twitter:description", content: "Save product links from any fashion store into named lists. See each piece's image and price, keep a running total, and share read-only." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/cba5a953-b640-4804-a3ab-02a0ae337c7c/id-preview-6d396271--0bb80ad8-b52b-4b21-8fbf-db7677e7b6bd.lovable.app-1785852801196.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/cba5a953-b640-4804-a3ab-02a0ae337c7c/id-preview-6d396271--0bb80ad8-b52b-4b21-8fbf-db7677e7b6bd.lovable.app-1785852801196.png" },
      { name: "theme-color", content: "#F5F1E6" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Listed" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.json" },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@72,500;72,600&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500&display=swap",
      },
    ],
  }),


  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  useEffect(() => {
    registerServiceWorker();
  }, []);

  // Silently give every first-time visitor an anonymous session so they can
  // build a list before deciding to create an account.
  useEffect(() => {
    void ensureAnonymousSession();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AnonGuardProvider>
          <InAppBrowserBanner />
          <AnonymousBanner />
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <div className="flex min-h-screen flex-col">
            <div className="flex-1">
              <Outlet />
            </div>
            <SiteFooter />
          </div>
          <InstallPrompt />
          <Toaster position="top-center" />
        </AnonGuardProvider>
      </I18nProvider>

    </QueryClientProvider>
  );
}

