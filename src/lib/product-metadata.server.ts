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
  /** True when a usable image was found but the title and/or price were not. */
  partial: boolean;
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

// Turn a descriptive URL slug into a readable product title. Returns null when
// the path has nothing usable (numeric-only paths, e.g. hm.com).
const GENERIC_SLUG_WORDS = new Set([
  "productpage",
  "product",
  "products",
  "p",
  "dp",
  "gp",
  "item",
  "items",
  "prod",
  "art",
  "sku",
  "en",
  "us",
  "de",
  "shop",
  "buy",
]);

export function titleFromUrlPath(target: URL): string | null {
  const segments = target.pathname.split("/").filter(Boolean);
  for (let i = segments.length - 1; i >= 0; i--) {
    const slug = decodeURIComponent(segments[i]!)
      .replace(/\.(html?|php|aspx?)$/i, "")
      .replace(/\.\d+$/, "")
      .replace(/[_+.]/g, "-");
    // Keep only alphabetic, non-generic words — this drops product IDs
    // (p01541751, ni112a0abc, a11) and boilerplate path segments.
    const words = slug
      .split("-")
      .filter(
        (word) =>
          /^[a-z]+$/i.test(word) && word.length > 1 && !GENERIC_SLUG_WORDS.has(word.toLowerCase()),
      );
    if (words.length < 2) continue;
    const title = words
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
    return title.slice(0, 300);
  }
  return null;
}


type ParsedHtml = {
  title: string | null;
  image_url: string | null;
  price: number | null;
  currency: string | null;
  site_name: string | null;
};

// Some pages "succeed" but return boilerplate titles such as
// "Dress | Vinted" or just the site name. Treat those as no title at all so
// the person fills in something meaningful instead.
export function isGenericTitle(
  title: string | null,
  siteName: string | null,
  hostname: string,
): boolean {
  if (!title) return true;
  const host = hostname.replace(/^www\./, "").toLowerCase();
  const brands = new Set(
    [siteName, host, host.split(".")[0]]
      .filter((value): value is string => Boolean(value))
      .map((value) => value.toLowerCase()),
  );

  const core = title
    .split(/[|·•–—]|(?:\s[-:]\s)/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !brands.has(part.toLowerCase()))
    .join(" ")
    .trim();

  if (!core) return true;
  if (brands.has(core.toLowerCase())) return true;
  if (core.length < 12) return true;
  const words = core.split(/\s+/).filter((word) => word.length > 1);
  return words.length < 2;
}


function parseHtml(html: string, baseUrl: string): ParsedHtml {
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
    baseUrl,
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
    site_name: metaContent(html, "og:site_name"),
  };
}


async function fetchHtml(
  url: string,
  timeoutMs: number,
  storeDomain: string,
  label: string,
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: BROWSER_HEADERS,
    });
    if (!response.ok) {
      const blocked = BLOCKING_STATUSES.has(response.status);
      console.warn(
        `[product-metadata] ${label} fetch failed status=${response.status} reason=${
          blocked ? "blocked" : "http_error"
        } domain=${storeDomain}`,
      );
      return null;
    }
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType && !/html|xml|text\//i.test(contentType)) {
      console.warn(
        `[product-metadata] ${label} unsupported content-type="${contentType}" domain=${storeDomain}`,
      );
      return null;
    }
    return (await response.text()).slice(0, 900_000);
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    console.warn(
      `[product-metadata] ${label} fetch failed reason=${aborted ? "timeout" : "network_error"} domain=${storeDomain}`,
      aborted ? "" : error,
    );
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// Ask the Wayback Machine whether a snapshot exists, then fetch it. Kept on a
// short leash so manual entry is reached promptly.
async function fetchArchivedHtml(
  targetUrl: string,
  storeDomain: string,
): Promise<{ html: string; snapshotUrl: string } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  let snapshotUrl: string | null = null;
  try {
    const response = await fetch(
      `https://archive.org/wayback/available?url=${encodeURIComponent(targetUrl)}`,
      { signal: controller.signal, headers: { accept: "application/json" } },
    );
    if (!response.ok) {
      console.warn(
        `[product-metadata] archive lookup failed status=${response.status} domain=${storeDomain}`,
      );
      return null;
    }
    const payload = (await response.json()) as {
      archived_snapshots?: { closest?: { available?: boolean; url?: string } };
    };
    const closest = payload.archived_snapshots?.closest;
    if (!closest?.available || !closest.url) {
      console.warn(`[product-metadata] archive snapshot missing domain=${storeDomain}`);
      return null;
    }
    snapshotUrl = closest.url.replace(/^http:/, "https:");
  } catch (error) {
    const aborted = error instanceof Error && error.name === "AbortError";
    console.warn(
      `[product-metadata] archive lookup failed reason=${aborted ? "timeout" : "network_error"} domain=${storeDomain}`,
    );
    return null;
  } finally {
    clearTimeout(timeout);
  }

  const html = await fetchHtml(snapshotUrl, 5000, storeDomain, "archive");
  return html ? { html, snapshotUrl } : null;
}

// Confirm an image URL actually serves an image before offering it as a
// pre-filled preview in the manual form.
async function imageLoads(url: string | null): Promise<boolean> {
  if (!url || !/^https?:\/\//i.test(url)) return false;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: { ...BROWSER_HEADERS, accept: "image/*,*/*;q=0.8" },
      signal: controller.signal,
      redirect: "follow",
    });
    if (!response.ok) return false;
    const type = response.headers.get("content-type") ?? "";
    void response.body?.cancel();
    return type === "" || /^image\//i.test(type);
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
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
      source: "none",
      blocked: false,
      stale: false,
      partial: false,
    };
  }

  const storeDomain = target.hostname.replace(/^www\./, "");
  const blocked = isKnownBlockedDomain(target.hostname);
  const failed: ProductMetadata = {
    title: titleFromUrlPath(target),
    image_url: null,
    price: null,
    currency: null,
    store_domain: storeDomain,
    success: false,
    source: "none",
    blocked,
    stale: false,
    partial: false,
  };

  if (target.protocol !== "http:" && target.protocol !== "https:") return failed;

  // Known blockers: skip the guaranteed-rejected direct request.
  if (!blocked) {
    const html = await fetchHtml(target.toString(), 9000, storeDomain, "direct");
    if (html) {
      const parsed = parseHtml(html, target.toString());
      const genericTitle = isGenericTitle(parsed.title, parsed.site_name, target.hostname);
      const usableTitle = genericTitle ? null : parsed.title;
      if (genericTitle && parsed.title) {
        console.warn(
          `[product-metadata] path=direct result=generic_title domain=${storeDomain} title="${parsed.title.slice(0, 80)}"`,
        );
      }

      if (parsed.price != null && usableTitle) {
        console.info(`[product-metadata] path=direct result=success domain=${storeDomain}`);
        return {
          title: usableTitle,
          image_url: parsed.image_url,
          price: parsed.price,
          currency: parsed.currency,
          store_domain: storeDomain,
          success: true,
          source: "direct",
          blocked,
          stale: false,
          partial: false,
        };
      }

      // Hybrid path: the photo is trustworthy, the details are not.
      if (await imageLoads(parsed.image_url)) {
        console.info(
          `[product-metadata] path=direct result=partial_image_only domain=${storeDomain} missing=${[
            usableTitle ? null : "title",
            parsed.price != null ? null : "price",
          ]
            .filter(Boolean)
            .join(",")}`,
        );
        return {
          title: usableTitle,
          image_url: parsed.image_url,
          price: parsed.price,
          currency: parsed.currency,
          store_domain: storeDomain,
          success: false,
          source: "direct",
          blocked,
          stale: false,
          partial: true,
        };
      }

      console.warn(`[product-metadata] path=direct result=incomplete domain=${storeDomain}`);
    }
  } else {
    console.info(`[product-metadata] path=archive reason=known_blocked domain=${storeDomain}`);
  }

  const archived = await fetchArchivedHtml(target.toString(), storeDomain);
  if (archived) {
    const parsed = parseHtml(archived.html, archived.snapshotUrl);
    const usableTitle = isGenericTitle(parsed.title, parsed.site_name, target.hostname)
      ? null
      : parsed.title;
    if (parsed.price != null || usableTitle || parsed.image_url) {
      console.info(`[product-metadata] path=archive result=success domain=${storeDomain}`);
      return {
        title: usableTitle ?? titleFromUrlPath(target),
        image_url: parsed.image_url,
        price: parsed.price,
        currency: parsed.currency,
        store_domain: storeDomain,
        // Archived data may be stale, so always let the person confirm it.
        success: false,
        source: "archive",
        blocked,
        stale: true,
        partial: false,
      };
    }
  }


  console.info(
    `[product-metadata] path=manual result=fallback blocked=${blocked} domain=${storeDomain}`,
  );
  return failed;
}

