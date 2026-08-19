import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ArrowLeft, Check, ClipboardList, Share2, Trash } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { ItemCard, type ItemCardData } from "@/components/item-card";
import { TotalsBar } from "@/components/totals-bar";
import { BudgetBar } from "@/components/budget-bar";
import { PlanningSection } from "@/components/planning-section";
import { ManualImageField } from "@/components/manual-image-field";

import { useT } from "@/lib/i18n";
import { getProductMetadata } from "@/lib/product-metadata.functions";
import { useAnonGuard } from "@/lib/anon-guard";


export const Route = createFileRoute("/_authenticated/lists/$listId")({
  head: () => ({
    meta: [
      { title: "List — Listed" },
      {
        name: "description",
        content:
          "View and manage your fashion shopping list: track saved pieces, compare prices, and keep a running total of your planned purchases.",
      },
      { property: "og:title", content: "List — Listed" },
      {
        property: "og:description",
        content:
          "View and manage your fashion shopping list: track saved pieces, compare prices, and keep a running total of your planned purchases.",
      },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { share?: boolean } =>
    search["share"] === "1" || search["share"] === true ? { share: true } : {},
  component: ListDetailPage,
});

type ManualDraft = {
  url: string;
  store_domain: string | null;
  title: string;
  price: string;
  currency: string;
  image_url: string;
  blocked: boolean;
  stale: boolean;
  partial: boolean;
};



function ListDetailPage() {
  const { listId } = Route.useParams();
  const { share: resumeShare } = Route.useSearch();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const t = useT();
  const { openPrompt } = useAnonGuard();
  const fetchMetadata = useServerFn(getProductMetadata);

  const [url, setUrl] = useState("");
  const [manual, setManual] = useState<ManualDraft | null>(null);
  const [copied, setCopied] = useState(false);
  const [pendingLinkItemId, setPendingLinkItemId] = useState<string | null>(null);
  const dragFrom = useRef<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const listQuery = useQuery({
    queryKey: ["list", listId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lists")
        .select(
          "id, name, share_token, planning_enabled, budget_enabled, budget, budget_currency",
        )
        .eq("id", listId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const otherListsQuery = useQuery({
    queryKey: ["other-lists", listId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lists")
        .select("id, name")
        .neq("id", listId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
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

  const checklistQuery = useQuery({
    queryKey: ["checklist", listId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("checklist_items")
        .select("id, description, linked_item_id, position")
        .eq("list_id", listId)
        .order("position", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const items = itemsQuery.data ?? [];
  const checklist = checklistQuery.data ?? [];
  const list = listQuery.data;

  function invalidateList() {
    queryClient.invalidateQueries({ queryKey: ["list", listId] });
  }

  const updateList = useMutation({
    mutationFn: async (patch: {
      planning_enabled?: boolean;
      budget_enabled?: boolean;
      budget?: number | null;
      budget_currency?: string | null;
    }) => {
      const { error } = await supabase.from("lists").update(patch).eq("id", listId);
      if (error) throw error;
    },
    onSuccess: invalidateList,
    onError: (error) => toast.error(error.message),
  });

  const checklistMutation = useMutation({
    mutationFn: async (
      action:
        | { kind: "add"; description: string }
        | { kind: "delete"; id: string }
        | { kind: "link"; id: string; itemId: string | null }
        | { kind: "reorder"; ids: string[] },
    ) => {
      if (action.kind === "add") {
        const { error } = await supabase.from("checklist_items").insert({
          list_id: listId,
          description: action.description.slice(0, 300),
          position: checklist.length,
        });
        if (error) throw error;
        return;
      }
      if (action.kind === "delete") {
        const { error } = await supabase.from("checklist_items").delete().eq("id", action.id);
        if (error) throw error;
        return;
      }
      if (action.kind === "link") {
        const { error } = await supabase
          .from("checklist_items")
          .update({ linked_item_id: action.itemId })
          .eq("id", action.id);
        if (error) throw error;
        return;
      }
      await Promise.all(
        action.ids.map((id, index) =>
          supabase.from("checklist_items").update({ position: index }).eq("id", id),
        ),
      );
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["checklist", listId] }),
    onError: (error) => toast.error(error.message),
  });

  const moveItem = useMutation({
    mutationFn: async ({
      itemId,
      destinationListId,
    }: {
      itemId: string;
      destinationListId: string;
    }) => {
      const { count } = await supabase
        .from("list_items")
        .select("id", { count: "exact", head: true })
        .eq("list_id", destinationListId);
      const { error: unlinkError } = await supabase
        .from("checklist_items")
        .update({ linked_item_id: null })
        .eq("linked_item_id", itemId);
      if (unlinkError) throw unlinkError;
      const { error } = await supabase
        .from("list_items")
        .update({ list_id: destinationListId, position: count ?? 0 })
        .eq("id", itemId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(t("item.moved"));
      queryClient.invalidateQueries({ queryKey: ["list-items", listId] });
      queryClient.invalidateQueries({ queryKey: ["checklist", listId] });
      queryClient.invalidateQueries({ queryKey: ["lists"] });
    },
    onError: (error) => toast.error(error.message),
  });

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
      const { data, error } = await supabase
        .from("list_items")
        .insert({
          list_id: listId,
          ...payload,
          position: items.length,
        })
        .select("id")
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: (newItemId) => {
      setUrl("");
      setManual(null);
      queryClient.invalidateQueries({ queryKey: ["list-items", listId] });
      queryClient.invalidateQueries({ queryKey: ["lists"] });
      
      if (list?.planning_enabled && checklist.some((entry) => !entry.linked_item_id)) {
        setPendingLinkItemId(newItemId);
      }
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
        blocked: metadata.blocked,
        stale: metadata.stale,
        partial: metadata.partial,
      });
      toast.info(
        metadata.partial
          ? t("addItem.manualEntry.partialNotice")
          : metadata.blocked
            ? t("addItem.manualEntry.blockedNotice", { store: metadata.store_domain ?? "" })
            : t("addItem.manualEntry.notice"),
      );

    },

    onError: () => toast.error(t("addItem.fetchFailed")),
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
    // Sharing is the point where an account becomes required.
    if (user.is_anonymous) {
      openPrompt("share", listId);
      return;
    }
    const shareUrl = `${window.location.origin}/shared/${token}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success(t("detail.shareCopied"));
    } catch {
      toast.info(shareUrl);
    }
  }

  const shareResumedRef = useRef(false);
  useEffect(() => {
    if (!resumeShare || shareResumedRef.current) return;
    if (!listQuery.data?.share_token) return;
    shareResumedRef.current = true;
    void handleShare();
    navigate({ to: "/lists/$listId", params: { listId }, search: {}, replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeShare, user.is_anonymous, listQuery.data?.share_token]);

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
          to="/lists"
          className="label-caps inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {t("lists.backToLists")}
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
              {t("detail.review")}
            </Link>
            <button
              onClick={handleShare}
              className="label-caps inline-flex items-center gap-2 border border-border px-4 py-3 transition-colors hover:bg-accent"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? t("detail.copied") : t("detail.share")}
            </button>
            <button
              onClick={() => {
                if (confirm(t("detail.deleteConfirm"))) deleteList.mutate();
              }}
              aria-label={t("detail.deleteList")}
              className="p-3 text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {!list?.planning_enabled ? (
            <button
              onClick={() => updateList.mutate({ planning_enabled: true })}
              className="label-caps border border-border px-4 py-2 transition-colors hover:bg-accent"
            >
              {t("planning.pill")}
            </button>
          ) : null}
          {!list?.budget_enabled ? (
            <button
              onClick={() => {
                const amountInput = prompt(
                  t("budget.amountPrompt"),
                  list?.budget != null ? String(list.budget) : "",
                );
                if (amountInput == null) return;
                const parsed = Number.parseFloat(amountInput.replace(",", "."));
                if (!Number.isFinite(parsed)) return;
                const currencyInput =
                  prompt(t("budget.currencyPrompt"), list?.budget_currency ?? "EUR") ?? "EUR";
                updateList.mutate({
                  budget_enabled: true,
                  budget: parsed,
                  budget_currency: (currencyInput || "EUR").toUpperCase().slice(0, 3),
                });
              }}
              className="label-caps border border-border px-4 py-2 transition-colors hover:bg-accent"
            >
              {t("budget.pill")}
            </button>
          ) : null}
        </div>

        {list?.budget_enabled ? (
          <BudgetBar
            budget={list.budget}
            currency={list.budget_currency}
            items={items}
            onSave={(budget, currency) =>
              updateList.mutate({ budget, budget_currency: currency })
            }
            onDisable={() => updateList.mutate({ budget_enabled: false })}
          />
        ) : null}

        {list?.planning_enabled ? (
          <PlanningSection
            entries={checklist}
            items={items}
            onAdd={(description) => checklistMutation.mutate({ kind: "add", description })}
            onDelete={(id) => checklistMutation.mutate({ kind: "delete", id })}
            onLink={(id, itemId) => checklistMutation.mutate({ kind: "link", id, itemId })}
            onReorder={(ordered) =>
              checklistMutation.mutate({ kind: "reorder", ids: ordered.map((row) => row.id) })
            }
            onDisable={() => updateList.mutate({ planning_enabled: false })}
          />
        ) : null}

        {pendingLinkItemId ? (
          <div className="mt-6 border border-border bg-card p-5">
            <p className="label-caps text-muted-foreground">{t("planning.linkPrompt")}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {checklist
                .filter((entry) => !entry.linked_item_id)
                .map((entry) => (
                  <button
                    key={entry.id}
                    onClick={() => {
                      checklistMutation.mutate({
                        kind: "link",
                        id: entry.id,
                        itemId: pendingLinkItemId,
                      });
                      setPendingLinkItemId(null);
                    }}
                    className="label-caps border border-border px-4 py-2 transition-colors hover:bg-accent"
                  >
                    {entry.description}
                  </button>
                ))}
              <button
                onClick={() => setPendingLinkItemId(null)}
                className="label-caps px-3 py-2 text-muted-foreground hover:text-foreground"
              >
                {t("planning.skip")}
              </button>
            </div>
          </div>
        ) : null}



        <form
          onSubmit={(event) => {
            event.preventDefault();
            const trimmed = url.trim();
            if (!trimmed) {
              toast.error(t("addItem.urlRequired"));
              return;
            }
            addFromUrl.mutate(trimmed);
          }}
          className="mt-8 flex flex-wrap items-end gap-4"
        >
          <div className="min-w-56 flex-1">
            <label htmlFor="product-url" className="label-caps text-muted-foreground">
              {t("addItem.label")}
            </label>
            <input
              id="product-url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder={t("addItem.placeholder")}
              className="mt-2 w-full border-b border-input bg-transparent py-2 text-base outline-none focus:border-ring"
            />
          </div>
          <button
            type="submit"
            disabled={addFromUrl.isPending || insertItem.isPending}
            className="label-caps bg-primary px-6 py-3 text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
          >
            {addFromUrl.isPending ? t("addItem.reading") : t("addItem.submit")}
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
            {manual.partial ? (
              <p className="mb-4 border-l-2 border-primary pl-3 text-sm text-foreground">
                {t("addItem.manualEntry.partialNotice")}
              </p>
            ) : manual.blocked ? (
              <p className="mb-4 border-l-2 border-primary pl-3 text-sm text-foreground">
                {t("addItem.manualEntry.blockedNotice", {
                  store: manual.store_domain ?? "",
                })}
              </p>
            ) : manual.stale ? (
              <p className="mb-4 border-l-2 border-primary pl-3 text-sm text-foreground">
                {t("addItem.manualEntry.archiveNotice")}
              </p>
            ) : null}

            <p className="label-caps text-muted-foreground">
              {t("addItem.manualEntry.heading")}
            </p>
            <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              {manual.store_domain ? (
                <img
                  src={`https://www.google.com/s2/favicons?sz=32&domain=${manual.store_domain}`}
                  alt=""
                  width={16}
                  height={16}
                  className="h-4 w-4 shrink-0"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : null}
              <span className="truncate">{manual.store_domain ?? manual.url}</span>
            </div>
            <p className="mt-1 break-all text-xs text-muted-foreground">{manual.url}</p>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label-caps text-muted-foreground">
                  {t("addItem.manualEntry.titleLabel")}
                </label>
                <input
                  value={manual.title}
                  onChange={(event) => setManual({ ...manual, title: event.target.value })}
                  className="mt-2 w-full border-b border-input bg-transparent py-2 outline-none focus:border-ring"
                  placeholder={t("addItem.manualEntry.titlePlaceholder")}
                />
              </div>
              <div>
                <label className="label-caps text-muted-foreground">
                  {t("addItem.manualEntry.priceLabel")}
                </label>
                <input
                  value={manual.price}
                  onChange={(event) => setManual({ ...manual, price: event.target.value })}
                  className="mt-2 w-full border-b border-input bg-transparent py-2 outline-none focus:border-ring"
                  placeholder={t("addItem.manualEntry.pricePlaceholder")}
                  inputMode="decimal"
                />
              </div>
              <div>
                <label className="label-caps text-muted-foreground">
                  {t("addItem.manualEntry.currencyLabel")}
                </label>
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
                <ManualImageField
                  key={manual.url}
                  value={manual.image_url}

                  onChange={(next) => setManual({ ...manual, image_url: next })}
                  userId={user.id}
                  label={t("addItem.manualEntry.imageLabel")}
                  placeholder={t("addItem.manualEntry.imagePlaceholder")}
                  initialPreviewName={
                    manual.partial && manual.image_url
                      ? t("addItem.manualEntry.imageFoundName")
                      : null
                  }
                />

              </div>

            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="submit"
                disabled={insertItem.isPending}
                className="label-caps bg-primary px-5 py-3 text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                {t("addItem.manualEntry.save")}
              </button>
              <button
                type="button"
                onClick={() => setManual(null)}
                className="label-caps px-3 py-3 text-muted-foreground hover:text-foreground"
              >
                {t("common.cancel")}
              </button>
            </div>
          </form>
        ) : null}

        <section className="mt-12">
          {items.length === 0 ? (
            <div className="max-w-md py-10">
              <h2 className="text-3xl leading-snug">{t("detail.empty.title")}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {t("detail.empty.body")}
              </p>
            </div>
          ) : (
            <div className="border-t border-border">
              {items.map((item, index) => (
                <ItemCard
                  key={item.id}
                  item={item as ItemCardData}
                  onRemove={(id) => removeItem.mutate(id)}
                  plannedLabel={
                    list?.planning_enabled
                      ? (checklist.find((entry) => entry.linked_item_id === item.id)
                          ?.description ?? null)
                      : null
                  }
                  otherLists={otherListsQuery.data ?? []}
                  onMove={(itemId, destinationListId) =>
                    moveItem.mutate({ itemId, destinationListId })
                  }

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
                {t("detail.dragHint")}
              </p>
            </div>
          )}
        </section>
      </main>

      <TotalsBar items={items} count={items.length} />
    </div>
  );
}
