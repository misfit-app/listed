import { createFileRoute, Link } from "@tanstack/react-router";
import { ItemCard, type ItemCardData } from "@/components/item-card";
import { TotalsBar } from "@/components/totals-bar";
import { Wordmark } from "@/components/site-header";
import { getSharedList } from "@/lib/shared-lists.functions";

export const Route = createFileRoute("/shared/$token")({
  loader: ({ params }) => getSharedList({ data: { token: params.token } }),
  head: ({ loaderData }) => {
    const name = loaderData?.list?.name;
    const title = name ? `${name} — a Listed list` : "List not found — Listed";
    const description = name
      ? `A read-only fashion shopping list shared from Listed: ${name}.`
      : "This Listed share link doesn't match any list.";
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
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Wordmark className="text-3xl" />
      <h1 className="mt-8 text-4xl">List not found</h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
        This share link doesn't match any list. It may have been deleted or the link is
        incomplete.
      </p>
      <Link to="/" className="label-caps mt-8 underline decoration-border underline-offset-4">
        Go to Listed
      </Link>
    </div>
  );
}

function SharedListPage() {
  const { list, items } = Route.useLoaderData();

  if (!list) return <NotFoundState />;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-baseline gap-2">
            <Wordmark />
          </Link>
          <span className="label-caps text-muted-foreground">Shared list · read only</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-10">
        <h1 className="border-b border-border pb-6 text-5xl leading-none sm:text-6xl">
          {list.name}
        </h1>

        <section className="mt-10">
          {items.length === 0 ? (
            <p className="py-12 text-lg text-muted-foreground">
              Nothing in this list yet.
            </p>
          ) : (
            <div className="border-t border-border">
              {items.map((item: ItemCardData) => (
                <ItemCard key={item.id} item={item as ItemCardData} />
              ))}
            </div>
          )}
        </section>
      </main>

      <TotalsBar items={items} count={items.length} />
    </div>
  );
}
