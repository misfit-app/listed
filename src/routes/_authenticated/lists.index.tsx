import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";

export const Route = createFileRoute("/_authenticated/lists/")({
  head: () => ({
    meta: [
      { title: "My lists — Listed" },
      {
        name: "description",
        content: "All your saved fashion shopping lists in one place.",
      },
      { property: "og:title", content: "My lists — Listed" },
      {
        property: "og:description",
        content: "All your saved fashion shopping lists in one place.",
      },
    ],
  }),
  component: MyListsPage,
});

function MyListsPage() {
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const listsQuery = useQuery({
    queryKey: ["lists"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lists")
        .select("id, name, created_at, list_items(count)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createList = useMutation({
    mutationFn: async (listName: string) => {
      const { data, error } = await supabase
        .from("lists")
        .insert({ name: listName, owner_id: user.id })
        .select("id")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setName("");
      setCreating(false);
      queryClient.invalidateQueries({ queryKey: ["lists"] });
      navigate({ to: "/lists/$listId", params: { listId: data.id } });
    },
    onError: (error) => toast.error(error.message),
  });

  const lists = listsQuery.data ?? [];

  return (
    <div className="min-h-screen">
      <SiteHeader email={user.email} />

      <main className="mx-auto max-w-5xl px-5 pb-24 pt-12">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <h1 className="text-5xl leading-none sm:text-6xl">My lists</h1>
          {!creating ? (
            <button
              onClick={() => setCreating(true)}
              className="label-caps inline-flex items-center gap-2 bg-primary px-5 py-3 text-primary-foreground transition-opacity hover:opacity-85"
            >
              <Plus className="h-3.5 w-3.5" /> New list
            </button>
          ) : null}
        </div>

        {creating ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const trimmed = name.trim();
              if (!trimmed) {
                toast.error("Give your list a name");
                return;
              }
              createList.mutate(trimmed.slice(0, 120));
            }}

            className="mt-8 flex flex-wrap items-end gap-4 border border-border bg-card p-5"
          >
            <div className="min-w-56 flex-1">
              <label htmlFor="list-name" className="label-caps text-muted-foreground">
                List name
              </label>
              <input
                id="list-name"
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Spring capsule, Wedding guest, Wishlist…"
                className="mt-2 w-full border-b border-input bg-transparent py-2 text-lg outline-none focus:border-ring"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={createList.isPending}
                className="label-caps bg-primary px-5 py-3 text-primary-foreground transition-opacity hover:opacity-85 disabled:opacity-50"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setName("");
                }}
                className="label-caps px-3 py-3 text-muted-foreground hover:text-foreground"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        {listsQuery.isLoading ? (
          <p className="mt-16 label-caps text-muted-foreground">Loading…</p>
        ) : lists.length === 0 ? (
          <div className="mt-20 max-w-md">
            <h2 className="text-3xl leading-snug">Nothing saved yet.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Make a list for the season, an event, or a slow-burn wishlist. Then paste in
              product links from any store — Listed pulls the image and price for you.
            </p>
            <button
              onClick={() => setCreating(true)}
              className="label-caps mt-8 inline-flex items-center gap-2 border border-border px-5 py-3 transition-colors hover:bg-accent"
            >
              <Plus className="h-3.5 w-3.5" /> Create your first list
            </button>
          </div>
        ) : (
          <ul className="mt-4">
            {lists.map((list) => {
              const count =
                (list.list_items as unknown as { count: number }[] | null)?.[0]?.count ?? 0;
              return (
                <li key={list.id}>
                  <Link
                    to="/lists/$listId"
                    params={{ listId: list.id }}
                    className="flex items-baseline justify-between gap-6 border-b border-border py-6 transition-colors hover:bg-accent/40"
                  >
                    <span className="font-display text-2xl sm:text-3xl">{list.name}</span>
                    <span className="label-caps shrink-0 text-muted-foreground">
                      {count} {count === 1 ? "item" : "items"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
