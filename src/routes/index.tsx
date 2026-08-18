import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ensureAnonymousSession } from "@/lib/anon-session";
import { SiteHeader } from "@/components/site-header";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Listed — fashion shopping lists you can share" },
      {
        name: "description",
        content:
          "Save product links from any fashion store into named lists. See each piece's image and price, keep a running total, and share read-only.",
      },
      { property: "og:title", content: "Listed — fashion shopping lists you can share" },
      {
        property: "og:description",
        content:
          "Save product links from any fashion store into named lists. See each piece's image and price, keep a running total, and share read-only.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const navigate = useNavigate();
  const t = useT();
  const howItWorksRef = useRef<HTMLDivElement>(null);

  const [starting, setStarting] = useState(false);

  // Only people with a real account skip the landing page; an anonymous
  // session still sees it.
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user && !data.user.is_anonymous) navigate({ to: "/lists", replace: true });
    });
  }, [navigate]);

  async function startList() {
    setStarting(true);
    try {
      const user = await ensureAnonymousSession();
      if (!user) throw new Error(t("auth.errors.generic"));
      const { data, error } = await supabase
        .from("lists")
        .insert({ name: t("landing.firstListName"), owner_id: user.id })
        .select("id")
        .single();
      if (error) throw error;
      navigate({ to: "/lists/$listId", params: { listId: data.id } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("auth.errors.generic"));
    } finally {
      setStarting(false);
    }
  }

  function scrollToHowItWorks(event: React.MouseEvent) {
    event.preventDefault();
    howItWorksRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const steps = [
    { key: "paste", title: t("landing.howItWorks.steps.paste.title"), body: t("landing.howItWorks.steps.paste.body") },
    { key: "total", title: t("landing.howItWorks.steps.total.title"), body: t("landing.howItWorks.steps.total.body") },
    { key: "share", title: t("landing.howItWorks.steps.share.title"), body: t("landing.howItWorks.steps.share.body") },
  ];

  const features = [
    {
      key: "paste",
      title: t("landing.features.paste.title"),
      body: t("landing.features.paste.body"),
    },
    {
      key: "totals",
      title: t("landing.features.totals.title"),
      body: t("landing.features.totals.body"),
    },
    {
      key: "share",
      title: t("landing.features.share.title"),
      body: t("landing.features.share.body"),
    },
    {
      key: "budget",
      title: t("landing.features.budget.title"),
      body: t("landing.features.budget.body"),
    },
    {
      key: "planning",
      title: t("landing.features.planning.title"),
      body: t("landing.features.planning.body"),
    },
  ];

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-14 md:grid-cols-2 md:items-center md:gap-16 md:pt-24">
          <div className="flex flex-col">
            <p className="label-caps text-muted-foreground">{t("landing.eyebrow")}</p>
            <h1 className="mt-5 text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">
              {t("landing.hero.titleLine1")}
              <br />
              {t("landing.hero.titleLine2")}
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">
              {t("landing.hero.subtitle")}
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
              <button
                onClick={startList}
                disabled={starting}
                className="label-caps w-full bg-primary px-7 py-4 text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50 sm:w-auto"
              >
                {t("landing.cta.start")}
              </button>
              <button
                onClick={scrollToHowItWorks}
                className="label-caps w-full border border-border px-7 py-4 text-foreground transition-colors hover:bg-secondary sm:w-auto"
              >
                {t("landing.cta.howItWorks")}
              </button>
            </div>
          </div>

          <div>
            <img
              src="/images/hero-app-screenshot.png"
              alt={t("landing.hero.imageAlt")}
              width={1408}
              height={1760}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
        </section>

        <section ref={howItWorksRef} id="how-it-works" className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <p className="label-caps text-muted-foreground">{t("landing.howItWorks.eyebrow")}</p>
            <div className="mt-8 flex snap-x gap-4 overflow-x-auto pb-4 sm:grid sm:grid-cols-3 sm:gap-10 sm:overflow-visible sm:pb-0">
              {steps.map((step, index) => (
                <div
                  key={step.key}
                  className="w-[72vw] shrink-0 snap-start sm:w-auto"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border font-display text-lg">
                    {index + 1}
                  </div>
                  <h2 className="mt-5 text-2xl">{step.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.key}>
                <h2 className="text-2xl">{feature.title}</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {feature.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

    </div>
  );
}
