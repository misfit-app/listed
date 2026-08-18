const BROWSER_HEADERS: Record<string, string> = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36",
  accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
  "accept-encoding": "gzip, deflate, br",
  "upgrade-insecure-requests": "1",
  "sec-fetch-dest": "document",
  "sec-fetch-mode": "navigate",
  "sec-fetch-site": "none",
  "sec-fetch-user": "?1",
  "sec-ch-ua": '"Chromium";v="138", "Google Chrome";v="138", "Not=A?Brand";v="24"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
  "cache-control": "no-cache",
  pragma: "no-cache",
};

// Statuses that indicate the site rejected a non-browser request rather than
// genuinely lacking the page. Never retried — one attempt per URL.
const BLOCKING_STATUSES = new Set([401, 403, 405, 406, 429, 503]);

// Domains known to always block automated fetches. Extend this list as new
// blockers are identified — direct fetches are skipped for these entirely.
const KNOWN_BLOCKED_DOMAINS = [
  "zara.com",
  "hm.com",
  "www2.hm.com",
  "zalando.com",
  "zalando.de",
  "zalando.co.uk",
  "zalando.fr",
  "zalando.it",
  "zalando.es",
  "zalando.nl",
  "zalando.pl",
  "zalando.se",
];

export function isKnownBlockedDomain(hostname: string): boolean {
  const host = hostname.replace(/^www\./, "").toLowerCase();
  return KNOWN_BLOCKED_DOMAINS.some(
    (domain) => host === domain || host.endsWith(`.${domain}`) || host.endsWith(domain),
  );
}

export type ProductMetadata = {
  title: string | null;
  image_url: string | null;
  price: number | null;
  currency: string | null;
  store_domain: string | null;
  success: boolean;
  /** Which path produced the data: direct fetch, Wayback snapshot, or nothing. */
  source: "direct" | "archive" | "none";
  /** True when the domain is on the known-blocked list. */
  blocked: boolean;
  /** True when values came from an archived snapshot and may be stale. */
  stale: boolean;
};


function decodeEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function metaContent(html: string, key: string): string | null {
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name|itemprop)=["']${key}["'][^>]*content=["']([^"']*)["']`,
      "i",
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name|itemprop)=["']${key}["']`,
      "i",
    ),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeEntities(match[1]);
  }
  return null;
}

function parsePrice(raw: string | null | undefined): number | null {
  if (!raw) return null;
  let text = String(raw).replace(/[^0-9.,]/g, "");
  if (!text) return null;
  const lastComma = text.lastIndexOf(",");
  const lastDot = text.lastIndexOf(".");
  if (lastComma > lastDot) {
    text = text.replace(/\./g, "").replace(",", ".");
  } else {
    text = text.replace(/,/g, "");
  }
  const value = Number.parseFloat(text);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100) / 100;
}

function normalizeCurrency(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = String(raw).trim().toUpperCase();
  if (/^[A-Z]{3}$/.test(code)) return code;
  const symbols: Record<string, string> = { "€": "EUR", $: "USD", "£": "GBP", "¥": "JPY" };
  return symbols[code] ?? null;
}

type JsonLdNode = Record<string, unknown>;

function collectJsonLdNodes(html: string): JsonLdNode[] {
  const nodes: JsonLdNode[] = [];
  const blocks = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  for (const block of blocks) {
    const body = block[1];
    if (!body) continue;
    try {
      const parsed: unknown = JSON.parse(body.trim());
      const queue: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (queue.length) {
        const node = queue.shift();
        if (!node || typeof node !== "object") continue;
        const record = node as JsonLdNode;
        nodes.push(record);
        for (const value of Object.values(record)) {
          if (Array.isArray(value)) queue.push(...value);
          else if (value && typeof value === "object") queue.push(value);
        }
      }
    } catch {
      // ignore malformed JSON-LD
    }
  }
  return nodes;
}

function isProductNode(node: JsonLdNode) {
  const type = node["@type"];
  if (typeof type === "string") return type.toLowerCase() === "product";
  if (Array.isArray(type)) return type.some((t) => String(t).toLowerCase() === "product");
  return false;
}

function fromJsonLd(html: string) {
  const nodes = collectJsonLdNodes(html);
  const product = nodes.find(isProductNode);
  let title: string | null = null;
  let image: string | null = null;
  let price: number | null = null;
  let currency: string | null = null;

  if (product) {
    if (typeof product["name"] === "string") title = decodeEntities(product["name"]);
    const rawImage = product["image"];
    if (typeof rawImage === "string") image = rawImage;
    else if (Array.isArray(rawImage) && typeof rawImage[0] === "string") image = rawImage[0];
    else if (rawImage && typeof rawImage === "object") {
      const url = (rawImage as JsonLdNode)["url"];
      if (typeof url === "string") image = url;
    }
  }

  const offerNode = nodes.find(
    (node) => node["price"] != null || node["lowPrice"] != null || node["priceCurrency"] != null,
  );
  if (offerNode) {
    price =
      parsePrice(offerNode["price"] as string) ?? parsePrice(offerNode["lowPrice"] as string);
    currency = normalizeCurrency(offerNode["priceCurrency"] as string);
  }

  return { title, image, price, currency };
}

function absoluteUrl(candidate: string | null, base: string): string | null {
  if (!candidate) return null;
  try {
    return new URL(candidate, base).toString();
  } catch {
    return null;
  }
}

export async function fetchProductMetadata(rawUrl: string): Promise<ProductMetadata> {
  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return {
      title: null,
      image_url: null,
      price: null,
      currency: null,
      store_domain: null,
      success: false,
    };
  }

  const storeDomain = target.hostname.replace(/^www\./, "");
  const empty: ProductMetadata = {
    title: null,
    image_url: null,
    price: null,
    currency: null,
    store_domain: storeDomain,
    success: false,
  };

  if (target.protocol !== "http:" && target.protocol !== "https:") return empty;

  let html = "";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(target.toString(), {
      redirect: "follow",
      signal: controller.signal,
      headers: BROWSER_HEADERS,
    });

    if (!response.ok) {
      const blocked = BLOCKING_STATUSES.has(response.status);
      console.warn(
        `[product-metadata] fetch failed status=${response.status} reason=${
          blocked ? "blocked" : "http_error"
        } domain=${storeDomain}`,
      );
      return empty;
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (contentType && !/html|xml|text\//i.test(contentType)) {
      console.warn(
        `[product-metadata] unsupported content-type="${contentType}" domain=${storeDomain}`,
      );
      return empty;
    }

    html = (await response.text()).slice(0, 900_000);
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    console.warn(
      `[product-metadata] fetch failed reason=${aborted ? "timeout" : "network_error"} domain=${storeDomain}`,
      aborted ? "" : error,
    );
    return empty;
  } finally {
    clearTimeout(timeout);
  }

  const jsonLd = fromJsonLd(html);

  const title =
    metaContent(html, "og:title") ??
    metaContent(html, "twitter:title") ??
    jsonLd.title ??
    (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
      ? decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)![1]!)
      : null);

  const image = absoluteUrl(
    metaContent(html, "og:image") ??
      metaContent(html, "og:image:secure_url") ??
      metaContent(html, "twitter:image") ??
      jsonLd.image,
    target.toString(),
  );

  const price =
    parsePrice(metaContent(html, "product:price:amount")) ??
    parsePrice(metaContent(html, "og:price:amount")) ??
    parsePrice(metaContent(html, "price")) ??
    jsonLd.price ??
    parsePrice(
      html.match(/itemprop=["']price["'][^>]*content=["']([^"']+)["']/i)?.[1] ??
        html.match(/itemprop=["']price["'][^>]*>([^<]+)</i)?.[1],
    );

  const currency =
    normalizeCurrency(metaContent(html, "product:price:currency")) ??
    normalizeCurrency(metaContent(html, "og:price:currency")) ??
    normalizeCurrency(metaContent(html, "priceCurrency")) ??
    jsonLd.currency ??
    "EUR";

  return {
    title: title ? title.slice(0, 300) : null,
    image_url: image,
    price,
    currency,
    store_domain: storeDomain,
    success: Boolean(price != null && (title || image)),
  };
}
