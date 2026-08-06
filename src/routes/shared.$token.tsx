import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ItemCard, type ItemCardData } from "@/components/item-card";
import { TotalsBar } from "@/components/totals-bar";
import { BudgetBar } from "@/components/budget-bar";
import { PlanningSection, type ChecklistEntry } from "@/components/planning-section";

import { Wordmark } from "@/components/site-header";
import { LanguageSwitcher } from "@/components/language-switcher";
import { FeedbackLink } from "@/components/feedback-dialog";
import { useT } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { getSharedList } from "@/lib/shared-lists.functions";

export const Route = createFileRoute("/shared/$token")({
  loader: ({ params }) => getSharedList({ data: { token: params.token } }),
  head: ({ loaderData }) => {
    const name = loaderData?.list?.name;
    const title = name ? `${name} — a Listed list` : "List not found — Listed";
    const description = name
      ? `A read-only fashion shopping list shared from Listed: ${name}. Browse the saved pieces, prices and running total.`
      : "This shared fashion shopping list could not be found. It may have been deleted, or the share link might be incorrect.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(name ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: SharedListPage,
  errorComponent: NotFoundState,
  notFoundComponent: NotFoundState,
});

function NotFoundState() {
  const t = useT();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Wordmark className="text-3xl" />
      <h1 className="mt-8 text-4xl">{t("shared.notFoundTitle")}</h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {t("shared.notFoundBody")}
      </p>
      <Link to="/" className="label-caps mt-8 underline decoration-border underline-offset-4">
        {t("common.goToApp")}
      </Link>
    </div>
  );
}

function SharedListPage() {
  const { list, items, checklist } = Route.useLoaderData();
  const t = useT();

  if (!list) return <NotFoundState />;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-baseline gap-2">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <FeedbackLink />
            <span className="label-caps text-muted-foreground">{t("shared.badge")}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-10">
        <h1 className="border-b border-border pb-6 text-5xl leading-none sm:text-6xl">
          {list.name}
        </h1>

        {list.budget_enabled ? (
          <BudgetBar budget={list.budget} currency={list.budget_currency} items={items} />
        ) : null}

        {list.planning_enabled ? (
          <PlanningSection entries={checklist} items={items} readOnly />
        ) : null}

        <section className="mt-10">
          {items.length === 0 ? (
            <p className="py-12 text-lg text-muted-foreground">{t("shared.empty")}</p>
          ) : (
            <div className="border-t border-border">
              {items.map((item: ItemCardData) => (
                <ItemCard
                  key={item.id}
                  item={item as ItemCardData}
                  plannedLabel={
                    list.planning_enabled
                      ? (checklist.find((entry: ChecklistEntry) => entry.linked_item_id === item.id)
                          ?.description ?? null)
                      : null
                  }
                />
              ))}
            </div>
          )}
        </section>

        <StartYourOwnList />
      </main>

      <TotalsBar items={items} count={items.length} />
    </div>
  );
}

function StartYourOwnList() {
  const t = useT();
  const sentinel = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
      },
      { rootMargin: "0px 0px -80px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={sentinel} className="mt-12 border-t border-border py-10">
      <div
        className={`transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"}`}
        aria-hidden={!visible}
      >
        <p className="label-caps text-muted-foreground">{t("sharedCta.heading")}</p>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          {t("sharedCta.body")}
        </p>
        {signedIn ? (
          <Link
            to="/lists"
            className="label-caps mt-5 inline-block border border-border px-4 py-2 transition-colors hover:border-foreground"
          >
            {t("sharedCta.myLists")}
          </Link>
        ) : (
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="label-caps mt-5 inline-block border border-border px-4 py-2 transition-colors hover:border-foreground"
          >
            {t("sharedCta.start")}
          </Link>
        )}
      </div>
    </div>
  );
}

