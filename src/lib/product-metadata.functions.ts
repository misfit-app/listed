import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const inputSchema = z.object({ url: z.string().trim().min(4).max(2000).url() });

export const getProductMetadata = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => inputSchema.parse(data))
  .handler(async ({ data }) => {
    const { fetchProductMetadata } = await import("./product-metadata.server");
    return fetchProductMetadata(data.url);
  });
