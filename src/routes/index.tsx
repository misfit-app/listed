import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { useT } from "@/lib/i18n";
import heroImage from "@/assets/hero.jpg";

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

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/lists", replace: true });
    });
  }, [navigate]);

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
  ];

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-14 md:grid-cols-2 md:items-center md:gap-16 md:pt-24">
          <div>
            <p className="label-caps text-muted-foreground">{t("landing.eyebrow")}</p>
            <h1 className="mt-5 text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">
              {t("landing.hero.titleLine1")}
              <br />
              {t("landing.hero.titleLine2")}
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">
              {t("landing.hero.subtitle")}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Link
                to="/auth"
                className="label-caps bg-primary px-7 py-4 text-primary-foreground transition-opacity hover:opacity-85"
              >
                {t("landing.cta.start")}
              </Link>
              <Link
                to="/auth"
                className="label-caps text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
              >
                {t("landing.cta.haveAccount")}
              </Link>
            </div>
          </div>

          <div className="order-first md:order-last">
            <img
              src={heroImage}
              alt={t("landing.hero.imageAlt")}
              width={1408}
              height={1760}
              className="aspect-[4/5] w-full object-cover"
            />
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

      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl px-5 py-8">
          <p className="label-caps text-muted-foreground">{t("landing.footer")}</p>
        </div>
      </footer>
    </div>
  );
}
