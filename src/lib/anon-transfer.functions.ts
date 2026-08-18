import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const transferAnonymousLists = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ anonAccessToken: z.string().min(20) }).parse(data))
  .handler(async ({ data, context }) => {
    const { transferAnonymousListsImpl } = await import("./anon-transfer.server");
    return transferAnonymousListsImpl(data.anonAccessToken, context.userId);
  });
