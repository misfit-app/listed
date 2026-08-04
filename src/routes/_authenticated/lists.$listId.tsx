import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, ClipboardList, Share2, Trash } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { ItemCard, type ItemCardData } from "@/components/item-card";
import { TotalsBar } from "@/components/totals-bar";
import { getProductMetadata } from "@/lib/product-metadata.functions";

export const Route = createFileRoute("/_authenticated/lists/$listId")({
  head: () => ({
    meta: [
      { title: "List — misfit" },
      { name: "description", content: "Your saved pieces, prices and running total." },
      { property: "og:title", content: "List — misfit" },
      {
        property: "og:description",
        content: "Your saved pieces, prices and running total.",
      },
    ],
  }),
  component: ListDetailPage,
});

type ManualDraft = {
  url: string;
  store_domain: string | null;
  title: string;
  price: string;
  currency: string;
  image_url: string;
};

function ListDetailPage() {
  const { listId } = Route.useParams();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const fetchMetadata = useServerFn(getProductMetadata);

  const [url, setUrl] = useState("");
  const [manual, setManual] = useState<ManualDraft | null>(null);
  const [copied, setCopied] = useState(false);
  const dragFrom = useRef<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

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

  const insertItem = useMutation({
    mutationFn: async (payload: {
      url: string;
      title: string | null;
      image_url: string | null;
      store_domain: string | null;
      price: number | null;
      currency: string | null;
      fetch_status: string;
    }) => {
      const { error } = await supabase.from("list_items").insert({
        list_id: listId,
        ...payload,
        position: items.length,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setUrl("");
      setManual(null);
      queryClient.invalidateQueries({ queryKey: ["list-items", listId] });
      queryClient.invalidateQueries({ queryKey: ["lists"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const removeItem = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("list_items").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["list-items", listId] });
      queryClient.invalidateQueries({ queryKey: ["lists"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const deleteList = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("lists").delete().eq("id", listId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lists"] });
      navigate({ to: "/lists" });
    },
    onError: (error) => toast.error(error.message),
  });

  const addFromUrl = useMutation({
    mutationFn: async (rawUrl: string) => fetchMetadata({ data: { url: rawUrl } }),
    onSuccess: (metadata, rawUrl) => {
      if (metadata.success) {
        insertItem.mutate({
          url: rawUrl,
          title: metadata.title,
          image_url: metadata.image_url,
          store_domain: metadata.store_domain,
          price: metadata.price,
          currency: metadata.currency ?? "EUR",
          fetch_status: "ok",
        });
        return;
      }
      setManual({
        url: rawUrl,
        store_domain: metadata.store_domain,
        title: metadata.title ?? "",
        price: metadata.price != null ? String(metadata.price) : "",
        currency: metadata.currency ?? "EUR",
        image_url: metadata.image_url ?? "",
      });
      toast.info("We couldn't read that page — add the details yourself.");
    },
    onError: () => toast.error("That link couldn't be read. Check the URL and try again."),
  });

  async function persistOrder(ordered: typeof items) {
    await Promise.all(
      ordered.map((item, index) =>
        supabase.from("list_items").update({ position: index }).eq("id", item.id),
      ),
    );
    queryClient.invalidateQueries({ queryKey: ["list-items", listId] });
  }

  function handleDragEnter(index: number) {
    const from = dragFrom.current;
    if (from == null || from === index) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(index, 0, moved);
    dragFrom.current = index;
    setDragIndex(index);
    queryClient.setQueryData(["list-items", listId], next);
  }

  async function handleShare() {
    const token = listQuery.data?.share_token;
    if (!token) return;
    const shareUrl = `${window.location.origin}/shared/${token}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Share link copied");
    } catch {
      toast.info(shareUrl);
    }
  }

  if (listQuery.isLoading) {
    return (
      <div className="min-h-screen">
        <SiteHeader email={user.email} />
        <p className="mx-auto max-w-5xl px-5 py-16 label-caps text-muted-foreground">
          Loading…
        </p>
      </div>
    );
  }

  if (!listQuery.data) {
    return (
      <div className="min-h-screen">
        <SiteHeader email={user.email} />
        <div className="mx-auto max-w-5xl px-5 py-24">
          <h1 className="text-4xl">List not found</h1>
          <Link to="/lists" className="label-caps mt-6 inline-block underline">
            Back to my lists
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader email={user.email} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-10">
        <Link
          to="/lists"
          className="label-caps inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> My lists
        </Link>

        <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <h1 className="text-5xl leading-none sm:text-6xl">{listQuery.data.name}</h1>
          <div className="flex items-center gap-3">
            <Link
              to="/lists/$listId/review"
              params={{ listId }}
              className="label-caps inline-flex items-center gap-2 border border-border px-4 py-3 transition-colors hover:bg-accent"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Review
            </Link>
            <button

              onClick={handleShare}
              className="label-caps inline-flex items-center gap-2 border border-border px-4 py-3 transition-colors hover:bg-accent"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Share"}
            </button>
            <button
              onClick={() => {
                if (confirm("Delete this list and all its items?")) deleteList.mutate();
              }}
              aria-label="Delete list"
              className="p-3 text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = url.trim();
            if (!trimmed) {
              toast.error("Paste a product link first");
              return;
            }
            addFromUrl.mutate(trimmed);
          }}
          className="mt-8 flex flex-wrap items-end gap-4"
        >
          <div className="min-w-56 flex-1">
            <label htmlFor="product-url" className="label-caps text-muted-foreground">
              Paste a product link
            </label>
            <input
              id="product-url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://store.com/product/…"
              className="mt-2 w-full border-b border-input bg-transparent py-2 text-base outline-none focus:border-ring"
            />
          </div>
          <button
            type="submit"
            disabled={addFromUrl.isPending || insertItem.isPending}
            className="label-caps bg-primary px-6 py-3 text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            {addFromUrl.isPending ? "Reading…" : "Add"}
          </button>
        </form>

        {manual ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const parsedPrice = Number.parseFloat(manual.price.replace(",", "."));
              insertItem.mutate({
                url: manual.url,
                title: manual.title.trim() ? manual.title.trim().slice(0, 300) : null,
                image_url: manual.image_url.trim() || null,
                store_domain: manual.store_domain,
                price: Number.isFinite(parsedPrice) ? parsedPrice : null,
                currency: (manual.currency || "EUR").toUpperCase().slice(0, 3),
                fetch_status: "failed_manual",
              });
            }}
            className="mt-6 border border-border bg-card p-5"
          >
            <p className="label-caps text-muted-foreground">Add details manually</p>
            <p className="mt-2 text-sm text-muted-foreground">{manual.url}</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-caps text-muted-foreground">Title</label>
                <input
                  value={manual.title}
                  onChange={(event) => setManual({ ...manual, title: event.target.value })}
                  className="mt-2 w-full border-b border-input bg-transparent py-2 outline-none focus:border-ring"
                  placeholder="Silk slip dress"
                />
              </div>
              <div>
                <label className="label-caps text-muted-foreground">Price</label>
                <input
                  value={manual.price}
                  onChange={(event) => setManual({ ...manual, price: event.target.value })}
                  className="mt-2 w-full border-b border-input bg-transparent py-2 outline-none focus:border-ring"
                  placeholder="245.00"
                  inputMode="decimal"
                />
              </div>
              <div>
                <label className="label-caps text-muted-foreground">Currency</label>
                <input
                  value={manual.currency}
                  onChange={(event) =>
                    setManual({ ...manual, currency: event.target.value.toUpperCase() })
                  }
                  maxLength={3}
                  className="mt-2 w-full border-b border-input bg-transparent py-2 uppercase outline-none focus:border-ring"
                  placeholder="EUR"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-caps text-muted-foreground">Image URL (optional)</label>
                <input
                  value={manual.image_url}
                  onChange={(event) => setManual({ ...manual, image_url: event.target.value })}
                  className="mt-2 w-full border-b border-input bg-transparent py-2 outline-none focus:border-ring"
                  placeholder="https://…"
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="submit"
                disabled={insertItem.isPending}
                className="label-caps bg-primary px-5 py-3 text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                Save item
              </button>
              <button
                type="button"
                onClick={() => setManual(null)}
                className="label-caps px-3 py-3 text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        <section className="mt-12">
          {items.length === 0 ? (
            <div className="max-w-md py-10">
              <h2 className="text-3xl leading-snug">This list is empty.</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Paste a link from any store above. We'll pull the image, title and price — and
                if a store hides them, you can type them in yourself.
              </p>
            </div>
          ) : (
            <div className="border-t border-border">
              {items.map((item, index) => (
                <ItemCard
                  key={item.id}
                  item={item as ItemCardData}
                  onRemove={(id) => removeItem.mutate(id)}
                  draggable
                  dragging={dragIndex === index}
                  onDragStart={() => {
                    dragFrom.current = index;
                    setDragIndex(index);
                  }}
                  onDragEnter={() => handleDragEnter(index)}
                  onDragEnd={() => {
                    dragFrom.current = null;
                    setDragIndex(null);
                    void persistOrder(items);
                  }}
                />
              ))}
              <p className="label-caps px-3 py-4 text-muted-foreground">
                Drag cards to reorder
              </p>
            </div>
          )}
        </section>
      </main>

      <TotalsBar items={items} count={items.length} />
    </div>
  );
}
