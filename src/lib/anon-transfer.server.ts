import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/**
 * Verifies that `anonAccessToken` belongs to an anonymous user and moves every
 * list owned by that user to `targetUserId`. Items and checklist entries follow
 * their list, so nothing else has to be rewritten.
 */
export async function transferAnonymousListsImpl(
  anonAccessToken: string,
  targetUserId: string,
): Promise<{ moved: number }> {
  const url = process.env["SUPABASE_URL"]!;
  const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"]!;

  const publicClient = createClient<Database>(url, publishableKey, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await publicClient.auth.getUser(anonAccessToken);
  const anonUser = data?.user;
  if (error || !anonUser) throw new Error("Could not verify the anonymous session");
  if (!anonUser.is_anonymous) throw new Error("Session is not anonymous");
  if (anonUser.id === targetUserId) return { moved: 0 };

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: moved, error: updateError } = await supabaseAdmin
    .from("lists")
    .update({ owner_id: targetUserId })
    .eq("owner_id", anonUser.id)
    .select("id");
  if (updateError) throw updateError;

  return { moved: moved?.length ?? 0 };
}
