import type { Product, ScanResult } from "./types";
import type { ClientScanData } from "./clientScan";
import { readCatalog } from "./catalog";
import { detectDiscovery, collectTechnologyCandidates, summarizeDiscovery, isBlockedHtml, safeProductSample, type DiscoveryPage, type PageAccess, type DiscoveryResult } from "./discovery.mjs";

// Transparent identity for public, unauthenticated reads.
const UA = "CavacoPlaybook/1.0";

export function normalizeUrl(input: string): URL | null {
  let s = (input || "").trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password || u.port) return null;
    // This is a public store-domain tool, not a private-network/IP-address fetcher.
    if (!u.hostname.includes(".") || /^\d+(?:\.\d+){3}$/.test(u.hostname) || u.hostname.includes(":") || /(?:^|\.)(?:localhost|local|internal|home|test|invalid|onion)\.?$/i.test(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

// Diagnostics and observation state belong to a single request (never shared mutable state).
export type FetchDiag = Record<string, string>;
type Fetcher = (url: string, ms: number, accept?: string) => Promise<Response | null>;
function createFetcher(diag: FetchDiag): Fetcher {
  return async (url, ms, accept = "*/*") => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), Math.max(1, ms));
    const key = (() => {
      try {
        const u = new URL(url);
        return u.pathname + (u.search.includes("page=") ? u.search.replace(/.*(page=\d+).*/, "?$1") : "");
      } catch { return "invalid-url"; }
    })();
    try {
      const res = await fetch(url, { signal: ctrl.signal, redirect: "follow", credentials: "omit", headers: { "user-agent": UA, accept, "accept-language": "en-US,en;q=0.9" } });
      diag[key] = String(res.status);
      return res;
    } catch (e) {
      diag[key] = "error: " + (e instanceof Error ? e.name : "fetchFailed");
      return null;
    } finally { clearTimeout(t); }
  };
}

type ReadPage = { page: { text: string; finalUrl: string } | null; access: PageAccess };

// Read public HTML under a hard body-size and wall-clock bound. Homepage redirects are
// restricted to the same domain (with or without www); extra PDPs never follow redirects.
async function fetchText(url: string, ms: number, diag: FetchDiag, sameStoreRedirect = false): Promise<ReadPage> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Math.max(1, ms));
  const original = new URL(url);
  const sameStore = (next: URL) => next.hostname.replace(/^www\./, "") === original.hostname.replace(/^www\./, "");
  let current = original;
  try {
    for (let i = 0; i <= 3; i++) {
      const res = await fetch(current.href, { signal: ctrl.signal, redirect: "manual", credentials: "omit", headers: { accept: "text/html,application/xhtml+xml", "user-agent": UA } });
      diag[original.pathname] = String(res.status);
      if ([401, 403, 429, 451].includes(res.status)) return { page: null, access: "blocked" };
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const location = res.headers.get("location");
        if (!sameStoreRedirect || !location || i === 3) return { page: null, access: "unreachable" };
        const next = new URL(location, current);
        if (!normalizeUrl(next.href) || next.protocol !== "https:" || !sameStore(next)) return { page: null, access: "unreachable" };
        current = next;
        continue;
      }
      if (!res.ok || !(res.headers.get("content-type") || "").includes("text/html") || !res.body) return { page: null, access: "unreachable" };
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "", remaining = 1_500_000;
      try {
        while (remaining > 0) {
          const { value, done } = await reader.read();
          if (done) break;
          const chunk = value.subarray(0, remaining);
          remaining -= chunk.byteLength;
          text += decoder.decode(chunk, { stream: true });
        }
        text += decoder.decode();
      } finally { void reader.cancel().catch(() => {}); }
      if (isBlockedHtml(text)) return { page: null, access: "blocked" };
      return text.trim() ? { page: { text, finalUrl: current.href }, access: "read" } : { page: null, access: "unreachable" };
    }
    return { page: null, access: "unreachable" };
  } catch (e) {
    diag[original.pathname] = "error: " + (e instanceof Error ? e.name : "fetchFailed");
    return { page: null, access: "unreachable" };
  } finally { clearTimeout(timer); }
}

async function fetchJson<T>(get: Fetcher, url: string, ms: number): Promise<T | null> {
  const res = await get(url, ms, "application/json");
  if (!res || !res.ok || !(res.headers.get("content-type") || "").includes("json")) return null;
  try { return (await res.json()) as T; } catch { return null; }
}

async function discoveryProductPage(origin: string, handle: string, ms: number, diag: FetchDiag): Promise<ReadPage> {
  if (!/^[a-z0-9_-]+$/i.test(handle) || ms <= 0) return { page: null, access: "not_attempted" };
  const url = safeProductSample(origin, "/products/" + handle);
  if (!url) return { page: null, access: "not_attempted" };
  return fetchText(url, ms, diag);
}

interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  product_type?: string;
  vendor?: string;
  tags?: string[] | string;
  options?: { name: string; values: string[] }[];
  variants?: { price: string; available?: boolean }[];
  created_at?: string;
  published_at?: string;
  url?: string;
}

const SOCIAL: { name: string; re: RegExp }[] = [
  { name: "Instagram", re: /href=["'][^"']*instagram\.com\/[A-Za-z0-9_.]+/i },
  { name: "TikTok", re: /href=["'][^"']*tiktok\.com\/@/i },
  { name: "Facebook", re: /href=["'][^"']*facebook\.com\/(?!sharer|tr\b|dialog)[A-Za-z0-9_.\-]+/i },
  { name: "Pinterest", re: /href=["'][^"']*pinterest\.[a-z.]+\/(?!pin\/create)[A-Za-z0-9_]+/i },
  { name: "YouTube", re: /href=["'][^"']*youtube\.com\/(@|c\/|channel\/|user\/)/i },
];

function meta(html: string, prop: string): string {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']|<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`,
    "i"
  );
  const m = html.match(re);
  return decodeEntities((m?.[1] ?? m?.[2] ?? "").trim());
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function toProduct(p: ShopifyProduct, origin: string): Product {
  const prices = (p.variants || []).map((v) => parseFloat(v.price)).filter((n) => !isNaN(n) && n > 0);
  const tags = Array.isArray(p.tags)
    ? p.tags
    : typeof p.tags === "string"
      ? p.tags.split(",").map((t) => t.trim()).filter(Boolean)
      : [];
  return {
    id: String(p.id),
    title: decodeEntities(p.title || ""),
    handle: p.handle,
    // Some stores use breadcrumb types ("Discipline > Boxing > Gloves"); keep the last part.
    type: (p.product_type || "").split(">").pop()!.trim(),
    vendor: p.vendor || "",
    tags,
    options: (p.options || []).map((o) => ({ name: o.name, values: o.values || [] })),
    price: prices.length ? Math.min(...prices) : 0,
    createdAt: p.published_at || p.created_at || "",
    url: p.url || `${origin}/products/${p.handle}`,
  };
}

const PLATFORMS: { id: ScanResult["platform"]; re: RegExp }[] = [
  { id: "shopify", re: /cdn\.shopify\.com|shopify\.theme|myshopify\.com|shopify-section/i },
  { id: "bigcommerce", re: /cdn\d*\.bigcommerce\.com|stencil-utils|bigcommerce/i },
  { id: "woocommerce", re: /wp-content\/plugins\/woocommerce|woocommerce/i },
  { id: "squarespace", re: /static1\.squarespace\.com|squarespace-cdn|Static\.SQUARESPACE_CONTEXT/i },
  { id: "wix", re: /static\.wixstatic\.com|wix-bolt|_wixCIDX|wix\.com\/website/i },
  { id: "ecwid", re: /app\.ecwid\.com|ecwid_script|Ecwid\./i },
  { id: "magento", re: /Magento_|mage\/cookies|\/static\/version\d+\/frontend|data-mage-init/i },
  { id: "salesforce", re: /demandware\.(static|store)|\/on\/demandware|dwanalytics/i },
];

function detectPlatform(html: string): ScanResult["platform"] {
  if (!html) return "unknown";
  for (const p of PLATFORMS) if (p.re.test(html)) return p.id;
  return "other";
}

function pct(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round((sorted.length - 1) * q)));
  return sorted[i];
}

export async function scanStore(input: string, budgetMs = 9000, client: ClientScanData | null = null, onTechnologyResearch?: (result: DiscoveryResult, candidates: ReturnType<typeof collectTechnologyCandidates>) => void): Promise<ScanResult> {
  const t0 = Date.now();
  const diag: FetchDiag = {};
  const fetchWithTimeout = createFetcher(diag);
  const u = normalizeUrl(input);
  if (!u) throw new Error("invalid_url");
  let origin = `https://${u.hostname}`;
  if (client?.origin) {
    try {
      const co = new URL(client.origin);
      // Only trust the browser's origin if it is the same store (allow www/apex redirects).
      if (co.protocol === "https:" && !co.port && !co.username && !co.password && co.hostname.replace(/^www\./, "") === u.hostname.replace(/^www\./, "")) origin = co.origin;
    } catch {
      /* ignore */
    }
  }
  const notes: string[] = [];
  const hasClient = !!client && Array.isArray(client.products) && client.products.length > 0;

  const per = Math.min(7000, budgetMs);
  const [homeFetch, page1, cols] = await Promise.all([
    fetchText(origin + "/", per, diag, true),
    hasClient ? Promise.resolve({ products: client!.products as ShopifyProduct[] }) : fetchJson<{ products: ShopifyProduct[] }>(fetchWithTimeout, `${origin}/products.json?limit=250&page=1`, per),
    hasClient
      ? Promise.resolve({ collections: (client!.collections || []).map((title) => ({ title: String(title) })) })
      : fetchJson<{ collections: { title: string; products_count?: number }[] }>(fetchWithTimeout, `${origin}/collections.json?limit=250`, per),
  ]);

  const home = homeFetch.page;
  let raw: ShopifyProduct[] = (page1?.products ?? []).slice(0, 1000);
  let capped = hasClient && raw.length >= 1000;
  if (homeFetch.access !== "blocked" && !hasClient && raw.length === 250 && Date.now() - t0 < budgetMs - 3000) {
    const more = await Promise.all(
      [2, 3, 4].map((n) =>
        fetchJson<{ products: ShopifyProduct[] }>(fetchWithTimeout, `${origin}/products.json?limit=250&page=${n}`, Math.max(2000, budgetMs - (Date.now() - t0) - 500))
      )
    );
    for (const m of more) if (m?.products?.length) raw = raw.concat(m.products);
    if (raw.length >= 1000) capped = true;
  } else if (!hasClient && raw.length === 250) {
    capped = true;
  }

  const html = home?.text ?? "";
  let productAccess: PageAccess = "not_attempted";
  const noteProductAccess = (access: PageAccess) => {
    if (productAccess === "not_attempted") productAccess = access;
    else if (productAccess !== access) productAccess = "partial";
  };
  const discoveryPages: DiscoveryPage[] = home ? [{ page: "homepage", origin: new URL(home.finalUrl).origin, html }] : [];
  const platform: ScanResult["platform"] = page1 ? "shopify" : detectPlatform(html);

  // Non-Shopify stores (or Shopify stores that hide their feed): read the catalog
  // from the WooCommerce Store API or the sitemap + product pages.
  let catalogCurrency = "";
  if (homeFetch.access !== "blocked" && !page1 && (home || platform !== "unknown")) {
    const cat = await readCatalog(origin, platform, html, fetchWithTimeout, t0 + budgetMs, (html, url, access) => {
      // Reuse up to three of the product pages the catalog reader already fetched.
      try {
        const pageOrigin = new URL(url).origin;
        if (new URL(pageOrigin).hostname.replace(/^www\./, "") !== u.hostname.replace(/^www\./, "")) return;
        noteProductAccess(access);
        if (html && access === "read" && discoveryPages.length < 4)
          discoveryPages.push({ page: "product page", origin: pageOrigin, html });
      } catch { /* skip invalid origin */ }
    });
    if (cat.products.length) raw = cat.products as ShopifyProduct[];
    catalogCurrency = cat.currency;
  }

  if (homeFetch.access === "blocked") notes.push("Blocked: storefront denied the public homepage scan.");
  else if (!home && !page1) notes.push("We couldn't reach this site.");
  if (!home && page1 && homeFetch.access !== "blocked") notes.push("We couldn't read your homepage, so technology and social links may be incomplete.");
  if (home && !raw.length) notes.push("We couldn't find a product list on this site, so we suggest personalizing by customer stage.");
  if (/password|opening soon/i.test(meta(html, "og:title")) || /<form[^>]+action=["'][^"']*\/password/i.test(html))
    notes.push("This store looks password protected.");

  // Public Shopify feed contains handles, but scripts may only be included on PDPs.
  // Use the final homepage origin only when it is the same store, and skip when time is low.
  if (platform === "shopify" && home && raw.length && !/password|opening soon/i.test(meta(html, "og:title"))) {
    const pageOrigin = new URL(home.finalUrl).origin;
    const remaining = Math.min(2000, budgetMs - (Date.now() - t0) - 400);
    if (remaining > 500 && new URL(pageOrigin).hostname.replace(/^www\./, "") === u.hostname.replace(/^www\./, "")) {
      const handle = raw.find(p => typeof p.handle === "string" && /^[a-z0-9_-]+$/i.test(p.handle))?.handle;
      if (handle) {
        const sample = await discoveryProductPage(pageOrigin, handle, remaining, diag);
        productAccess = sample.access;
        if (sample.page) discoveryPages.push({ page: "product page", origin: pageOrigin, html: sample.page.text });
      }
    }
  }
  const discovery = detectDiscovery(discoveryPages, homeFetch.access === "blocked", { homepage: homeFetch.access, product: productAccess });
  // Only an explicitly opted-in internal research caller receives unresolved candidates.
  onTechnologyResearch?.(discovery, collectTechnologyCandidates(discoveryPages));

  const products = raw.map((p) => toProduct(p, origin));
  const prices = products.map((p) => p.price).filter((n) => n > 0).sort((a, b) => a - b);
  const priceRange: [number, number] | null = prices.length ? [pct(prices, 0.05), pct(prices, 0.95)] : null;

  // Preserve the legacy plan and lead shape, but derive its positive signals from the
  // precise fingerprint registry. These are not proof that a particular channel is active.
  const detected = new Set(discovery.findings.map(f => f.vendor));
  const first = (names: string[]) => names.find(name => detected.has(name)) ?? null;
  const tools: ScanResult["tools"] = {
    email: first(["Klaviyo", "Omnisend", "Mailchimp", "Braze"]),
    sms: first(["Attentive", "Postscript"]),
    reviews: first(["Yotpo Reviews", "Judge.me", "Okendo Reviews", "Stamped", "Loox", "Junip", "Bazaarvoice", "REVIEWS.io", "PowerReviews", "Trustpilot"]),
    chat: first(["Gorgias", "Re:amaze", "Tidio", "Zendesk", "Intercom"]),
    ads: Object.entries({
      "Meta Pixel": "Meta", "Google Ads tag": "Google", "TikTok Pixel": "TikTok",
      "Pinterest Tag": "Pinterest", "Snap Pixel": "Snapchat", "Microsoft Advertising UET": "Microsoft", "Criteo OneTag": "Criteo",
    }).filter(([vendor]) => detected.has(vendor)).map(([,name]) => name),
  };

  const social = SOCIAL.filter((s) => s.re.test(html)).map((s) => s.name);

  const typeCounts = new Map<string, number>();
  for (const p of products) if (p.type) typeCounts.set(p.type, (typeCounts.get(p.type) || 0) + 1);
  const categories = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);

  const newArrivals = [...products]
    .filter((p) => p.createdAt)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, 5)
    .map((p) => p.title);

  const name =
    meta(html, "og:site_name") ||
    (client?.meta?.name ? decodeEntities(client.meta.name) : "") ||
    decodeEntities((html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || "").split(/[|–—-]/)[0].trim()) ||
    u.hostname.replace(/^www\./, "");

  const currency =
    html.match(/Shopify\.currency\s*=\s*\{[^}]*"active"\s*:\s*"([A-Z]{3})"/)?.[1] ||
    html.match(/"currency(?:Code)?"\s*:\s*"([A-Z]{3})"/)?.[1] ||
    meta(html, "og:price:currency") ||
    (/^[A-Z]{3}$/.test(catalogCurrency) ? catalogCurrency : "") ||
    (client?.meta?.currency && /^[A-Z]{3}$/.test(client.meta.currency) ? client.meta.currency : "") ||
    "USD";

  return {
    url: input,
    origin,
    host: u.hostname.replace(/^www\./, ""),
    name,
    description: meta(html, "description") || meta(html, "og:description") || decodeEntities(client?.meta?.description || "").slice(0, 400),
    platform,
    reachable: !!(home || page1),
    homepageRead: !!home,
    discovery: summarizeDiscovery(discovery),
    productCount: products.length,
    productCountCapped: capped,
    priceRange,
    currency,
    categories,
    newArrivals,
    tools,
    social,
    products,
    collections: (cols?.collections || []).map((c) => decodeEntities(c.title)).slice(0, 200),
    notes,
    ms: Date.now() - t0,
    diag: { ...diag },
  };
}
