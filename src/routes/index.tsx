import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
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

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/lists", replace: true });
    });
  }, [navigate]);

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 pt-14 md:grid-cols-2 md:items-center md:gap-16 md:pt-24">
          <div>
            <p className="label-caps text-muted-foreground">Fashion shopping lists</p>
            <h1 className="mt-5 text-5xl leading-[0.95] sm:text-6xl lg:text-7xl">
              Everything you want,
              <br />
              on one page.
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-muted-foreground">
              Paste a product link from any store. Listed pulls in the image, the title and
              the price, keeps a running total, and turns the whole thing into a link you can
              send to anyone.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Link
                to="/auth"
                className="label-caps bg-primary px-7 py-4 text-primary-foreground transition-opacity hover:opacity-85"
              >
                Start a list
              </Link>
              <Link
                to="/auth"
                className="label-caps text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
              >
                I already have an account
              </Link>
            </div>
          </div>

          <div className="order-first md:order-last">
            <img
              src={heroImage}
              alt="Neutral linen shirt, tan leather bag and silk scarf on a cream backdrop"
              width={1408}
              height={1760}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:grid-cols-3">
            {[
              {
                title: "Paste, don't retype",
                body: "Links from any fashion store become cards with imagery and price. If a store hides its data, fill it in by hand.",
              },
              {
                title: "Totals, honestly",
                body: "Mixed currencies stay separate — EUR 245.00 + USD 60.00 — so nothing is quietly converted for you.",
              },
              {
                title: "Share read-only",
                body: "Every list gets a private link. Friends see the pieces and the total, and can't change a thing.",
              },
            ].map((feature) => (
              <div key={feature.title}>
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
          <p className="label-caps text-muted-foreground">Listed — save it, see it, share it</p>
        </div>
      </footer>
    </div>
  );
}
