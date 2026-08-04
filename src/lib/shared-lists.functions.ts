import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const inputSchema = z.object({ token: z.string().trim().min(4).max(64) });

export const getSharedList = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const { loadSharedList } = await import("./shared-lists.server");
    return loadSharedList(data.token);
  });
