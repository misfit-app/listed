import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

function publishableClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const url = process.env["SUPABASE_URL"]!;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export type SharedListPayload = {
  list: { id: string; name: string; share_token: string } | null;
  items: {
    id: string;
    url: string;
    store_domain: string | null;
    title: string | null;
    image_url: string | null;
    price: number | null;
    currency: string | null;
  }[];
};

export async function loadSharedList(token: string): Promise<SharedListPayload> {
  const supabase = publishableClient();
  const { data: lists } = await supabase.rpc("get_shared_list", { _share_token: token });
  const list = lists?.[0];
  if (!list) return { list: null, items: [] };

  const { data: items } = await supabase.rpc("get_shared_list_items", {
    _share_token: token,
  });

  return {
    list: { id: list.id, name: list.name, share_token: list.share_token },
    items: (items ?? []).map((item) => ({
      id: item.id,
      url: item.url,
      store_domain: item.store_domain,
      title: item.title,
      image_url: item.image_url,
      price: item.price,
      currency: item.currency,
    })),
  };
}
