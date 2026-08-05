import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { TotalsBar } from "@/components/totals-bar";
import { formatMoney } from "@/lib/totals";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/lists/$listId_/review")({
  head: () => ({
    meta: [
      { title: "Review list — Listed" },
      {
        name: "description",
        content: "A read-only summary of your saved pieces, ready to buy.",
      },
      { property: "og:title", content: "Review list — Listed" },
      {
        property: "og:description",
        content: "A read-only summary of your saved pieces, ready to buy.",
      },
    ],
  }),
  component: ReviewPage,
});

function ReviewPage() {
  const { listId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const { t, intlLocale } = useI18n();

  const listQuery = useQuery({
    queryKey: ["list", listId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lists")
        .select("id, name, share_token")
        .eq("id", listId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const itemsQuery = useQuery({
    queryKey: ["list-items", listId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("list_items")
        .select("id, url, title, image_url, store_domain, price, currency, position")
        .eq("list_id", listId)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const items = itemsQuery.data ?? [];

  if (listQuery.isLoading) {
    return (
      <div className="min-h-screen">
        <SiteHeader email={user.email} containerClassName="mx-auto max-w-5xl px-5" />
        <p className="mx-auto max-w-5xl px-5 py-16 label-caps text-muted-foreground">
          {t("common.loading")}
        </p>
      </div>
    );
  }

  if (!listQuery.data) {
    return (
      <div className="min-h-screen">
        <SiteHeader email={user.email} containerClassName="mx-auto max-w-5xl px-5" />
        <div className="mx-auto max-w-5xl px-5 py-24">
          <h1 className="text-4xl">{t("lists.notFound")}</h1>
          <Link to="/lists" className="label-caps mt-6 inline-block underline">
            {t("lists.backToMyLists")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader email={user.email} containerClassName="mx-auto max-w-5xl px-5" />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-10">
        <Link
          to="/lists/$listId"
          params={{ listId }}
          className="label-caps inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t("review.backToList")}
        </Link>

        <div className="mt-6 border-b border-border pb-6">
          <p className="label-caps text-muted-foreground">{t("review.eyebrow")}</p>
          <h1 className="mt-2 text-5xl leading-none sm:text-6xl">{listQuery.data.name}</h1>
        </div>

        <section className="mt-10">
          {items.length === 0 ? (
            <div className="max-w-md py-10">
              <h2 className="text-3xl leading-snug">{t("review.empty.title")}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {t("review.empty.body")}
              </p>
              <Link
                to="/lists/$listId"
                params={{ listId }}
                className="label-caps mt-6 inline-block underline decoration-border underline-offset-4"
              >
                {t("review.backToList")}
              </Link>
            </div>
          ) : (
            <div className="border-t border-border">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="flex items-center gap-4 border-b border-border bg-card/40 p-3 sm:gap-6 sm:p-4"
                >
                  <div className="h-16 w-14 shrink-0 overflow-hidden bg-muted sm:h-20 sm:w-16">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.title ?? t("item.imageAlt")}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center label-caps text-muted-foreground">
                        —
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="label-caps text-muted-foreground">
                      {item.store_domain ?? t("item.link")}
                    </p>
                    <h3 className="mt-1 line-clamp-2 text-base leading-snug sm:text-lg">
                      {item.title ?? item.url}
                    </h3>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-base tabular-nums">
                      {item.price != null
                        ? formatMoney(
                            Number(item.price),
                            (item.currency || "EUR").toUpperCase(),
                            intlLocale,
                          )
                        : t("item.noPrice")}
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="label-caps inline-flex items-center gap-1 text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
                    >
                      {t("item.viewAtStore")} <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <TotalsBar items={items} count={items.length} />
    </div>
  );
}
