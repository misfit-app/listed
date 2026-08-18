import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { ensureAnonymousSession } from "@/lib/anon-session";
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
              <button
                onClick={startList}
                disabled={starting}
                className="label-caps bg-primary px-7 py-4 text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                {t("landing.cta.start")}
              </button>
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

    </div>
  );
}
