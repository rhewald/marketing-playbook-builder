// Technology fingerprints are observations, not a claim that a paid feature is enabled.
import { TECHNOLOGY_RULES } from "./technology-signatures.mjs";
// Match executable script references or explicit configuration URLs, never vendor names in page copy.
// Sources: vendor integration documentation; see docs/discovery-fingerprints.md.
const RULES = [
  ...TECHNOLOGY_RULES,
  { vendor: "Boost AI Search & Discovery", category: "Search & merchandising", signal: "Integration", label: "Boost theme search/filter script", hosts: /^cdn\.shopify\.com$/i, path: /\/assets\/boost-pfs-(?:init|filter|search)(?:\.min)?\.js$/i, local: /\/assets\/boost-pfs-(?:init|filter|search)(?:\.min)?\.js$/i },
  { vendor: "Fast Simon", category: "Search & discovery", signal: "Integration", label: "Fast Simon frontend SDK", hosts: /^assets\.fastsimon\.com$/i, path: /^\/sdk\/[^/]+\/fast_simon_sdk\.js$/i },
  { vendor: "Dynamic Yield", category: "Personalization & recommendations", signal: "Integration", label: "Dynamic Yield experience script", hosts: /^cdn(?:-eu)?\.dynamicyield\.com$/i, path: /^\/api\/[^/]+\/api_(?:static|dynamic)\.js$/i },
  { vendor: "Clerk.io", category: "Search & recommendations", signal: "Integration", label: "Clerk.js onsite SDK", hosts: /^cdn\.clerk\.io$/i, path: /^\/clerk\.js$/i },
  { vendor: "Clerk.io", category: "Search & recommendations", signal: "Integration", label: "Clerk.io custom CDN script", hosts: /^custom\.clerk\.io$/i, path: /^\/[^/]+\.js$/i },
  { vendor: "Cavaco AI", category: "Personalization & discovery", signal: "Integration", label: "Cavaco Shopify app JavaScript", hosts: /^cdn\.shopify\.com$/i, path: /^\/extensions\/[^/]+\/cavaco-ai-\d+\/assets\/cavacoai\.js$/i },
  { vendor: "Algolia", category: "Search & discovery", signal: "Integration", label: "Algolia search client or API", hosts: /(?:^|\.)(?:algolia\.net|algolianet\.com)$/i, path: /./, cdn: /^(?:cdn\.jsdelivr\.net|unpkg\.com)$/i, cdnPath: /\/(?:npm\/)?(?:algoliasearch|@algolia\/client-search)(?:[@/]|$)/i, local: /\/algolia_(?:instant_search|autocomplete|search)[^/]*\.js$/i },
  { vendor: "Constructor", category: "Search & discovery", signal: "Integration", label: "Constructor discovery endpoint", hosts: /^(?:ac|pcs)\.cnstrc\.com$/i, path: /^\/(?:search|autocomplete|browse|recommendations)(?:\/|$)/i },
  { vendor: "Constructor", category: "Search & discovery", signal: "Tracking only", label: "Constructor behavioral beacon", hosts: /^(?:www\.)?cnstrc\.com$/i, path: /^\/js\/cust\/[^/]+\.js$/i },
  { vendor: "Bloomreach Discovery", category: "Search & discovery", signal: "Tracking only", label: "Bloomreach Discovery pixel", hosts: /^cdn\.brcdn\.com$/i, path: /^\/v1\/(?:siv\/)?br-trk-[^/]+\.js$/i },
  { vendor: "Searchspring", category: "Search & merchandising", signal: "Integration", label: "Searchspring search endpoint", hosts: /(?:^|\.)a\.searchspring\.io$/i, path: /^\/api\/(?:search|suggest|recommendation|autocomplete)\//i },
  { vendor: "Searchspring", category: "Search & merchandising", signal: "Tracking only", label: "Searchspring IntelliSuggest script", hosts: /^cdn\.searchspring\.net$/i, path: /^\/intellisuggest\/is\.min\.js$/i },
  { vendor: "Searchspring", category: "Search & merchandising", signal: "Tracking only", label: "Searchspring analytics endpoint", hosts: /^analytics\.searchspring\.net$/i, path: /^\/beacon\//i },
  { vendor: "Klevu", category: "Search & discovery", signal: "Integration", label: "Klevu search script or API", hosts: /^js\.klevu\.com$/i, path: /^\/(?:core|theme)\//i },
  { vendor: "Klevu", category: "Search & discovery", signal: "Integration", label: "Klevu search endpoint", hosts: /(?:^|\.)ksearchnet\.com$/i, path: /^\/cs\/v\d+\/search/i },
  { vendor: "Nosto", category: "Personalization & discovery", signal: "Integration", label: "Nosto onsite client", hosts: /^connect\.nosto\.com$/i, path: /^\/include\//i },
  { vendor: "Nosto", category: "Personalization & discovery", signal: "Integration", label: "Nosto search API", hosts: /^search\.nosto\.com$/i, path: /^\/v1\/graphql/i },
  { vendor: "Sitecore Discover (Reflektion)", category: "Search & discovery", signal: "Integration", label: "Sitecore Discover API", hosts: /^api\.rfksrv\.com$/i, path: /./ },
  { vendor: "Sitecore Discover (Reflektion)", category: "Search & discovery", signal: "Integration", label: "Sitecore Discover delegated endpoint", hosts: /^[a-z0-9-]+\.rfk\.[a-z0-9.-]+$/i, path: /^\/(?:api|search|discover)(?:\/|$)/i },
  { vendor: "Rebuy", category: "Recommendations & cart", signal: "Integration", label: "Rebuy onsite JavaScript", hosts: /^cdn\.rebuyengine\.com$/i, path: /^\/onsite\/js\/rebuy\.js$/i },
  { vendor: "Doofinder", category: "Search & discovery", signal: "Integration", label: "Doofinder search layer script", hosts: /^(?:[a-z0-9-]+-config|cdn)\.doofinder\.com$/i, path: /\/(?:2\.x|js|search)\//i },
  { vendor: "Coveo", category: "Search & discovery", signal: "Integration", label: "Coveo commerce frontend", hosts: /^static\.cloud\.coveo\.com$/i, path: /^(?:\/shopify\/.*\/commerce\.esm\.js|\/headless\/.*\/commerce\/headless(?:\.esm)?\.js|\/atomic\/.*\/atomic\.esm\.js)$/i },
  { vendor: "Coveo", category: "Search & discovery", signal: "Tracking only", label: "Coveo analytics client", hosts: /^static\.cloud\.coveo\.com$/i, path: /^\/coveo\.analytics\.js\//i },
];

// Parse actual elements and executable script URLs, not words in page copy or inert templates.
function observations(html) {
  const urls = [], tags = [], configs = [];
  const inert = [];
  const tokens = /<!--[\s\S]*?-->|<script\b([^>]*)>([\s\S]*?)(?:<\/script\s*>|$)|<(\/?)(template|pre|code|style)\b[^>]*>|<([a-z][\w-]*)\b([^>]*)>/gi;
  for (const m of html.matchAll(tokens)) {
    if (m[4]) {
      const name = m[4].toLowerCase();
      if (!m[3]) inert.push(name);
      else {
        const i = inert.lastIndexOf(name);
        if (i >= 0) inert.splice(i);
      }
      continue;
    }
    if (inert.length) continue;
    if (m[5]) {
      const attrs = new Map();
      for (const attr of m[6].matchAll(/(?:^|\s)([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        attrs.set(attr[1].toLowerCase(), attr[2] ?? attr[3] ?? attr[4] ?? "");
      }
      tags.push(attrs);
      continue;
    }
    if (typeof m[1] !== "string") continue;
    const attrs = m[1];
    const type = attrs.match(/(?:^|\s)type\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const scriptType = (type?.[1] ?? type?.[2] ?? type?.[3] ?? "").toLowerCase();
    if (scriptType && !/^(?:module|(?:text|application)\/(?:java|ecma)script)$/.test(scriptType)) continue;
    const src = attrs.match(/(?:^|\s)src\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    if (src) { urls.push(src[1] ?? src[2] ?? src[3]); continue; }
    for (const url of m[2].replace(/\\+\//g, "/").matchAll(/["'\x60]((?:https?:)?\/\/[^"' \x60\\<>]+)["'\x60]/gi)) urls.push(url[1]);
    // Capture only the tag prefix (never the account/measurement ID) from actual config calls.
    for (const match of m[2].matchAll(/\bgtag\s*\(\s*['"]config['"]\s*,\s*['"](AW|G|GT)-[A-Z0-9]+['"]/gi)) configs.push(match[1].toUpperCase());
  }
  return { urls, tags, configs };
}

const MARKUP_RULES = [
  { vendor: "Judge.me", category: "Product reviews", signal: "Integration", label: "Judge.me review widget element", test: a => (a.get("class") || "").split(/\s+/).includes("jdgm-widget") },
  { vendor: "Okendo Reviews", category: "Product reviews", signal: "Integration", label: "Okendo review widget element", test: a => a.has("data-oke-widget") || a.has("data-oke-reviews-product-id") },
  { vendor: "Smile.io", category: "Loyalty & referrals", signal: "Integration", label: "Smile reward deep-link element", test: a => a.has("data-smile-deep-link") },
  { vendor: "LoyaltyLion", category: "Loyalty & referrals", signal: "Integration", label: "LoyaltyLion program container", test: a => a.get("id") === "loyaltylion" },
  { vendor: "Replo", category: "Landing & page builders", signal: "Integration", label: "Replo product-price component", test: a => a.has("data-replo-price") || a.has("data-replo-compare-price") },
  { vendor: "PageFly", category: "Landing & page builders", signal: "Integration", label: "PageFly element attribute", test: a => a.has("data-pf-type") && !!a.get("data-pf-type") },
  { vendor: "Unbounce", category: "Landing & page builders", signal: "Integration", label: "Unbounce page root", test: a => a.get("id") === "lp-pom-root" },
  { vendor: "Typeform", category: "Guided selling & forms", signal: "Integration", label: "Typeform embedded widget element", test: a => a.has("data-tf-widget") },
];

const googleSignal = (prefix) => ({
  vendor: prefix === "AW" ? "Google Ads tag" : prefix === "G" ? "Google Analytics 4" : "Google tag",
  category: prefix === "AW" ? "Advertising signals" : prefix === "G" ? "Analytics" : "Tag management",
  signal: "Tracking only",
  label: "Google " + prefix + "- measurement configuration",
});

export function safeProductSample(origin, candidate) {
  // Only a same-origin, public product page; never follow a different hostname or URL parameters.
  try {
    const base = new URL(origin);
    const url = new URL(candidate, base);
    if (url.protocol !== "https:" || url.origin !== base.origin || url.username || url.password) return null;
    if (!/^\/products\/[a-z0-9_-]+\/?$/i.test(url.pathname)) return null;
    url.search = "";
    url.hash = "";
    return url.href;
  } catch { return null; }
}

export function isBlockedHtml(text) {
  const title = text.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]?.trim() || "";
  return /^(?:just a moment\.{0,3}|access denied|request blocked|attention required!\s*\|\s*cloudflare|verify you are human)$/i.test(title)
    || /<form\b[^>]*\b(?:id=["']challenge-form["']|action=["'][^"']*\/password["'])/i.test(text);
}

export const REGISTRY_VERSION = "2026-12-22.1";

export function detectDiscovery(pages, homepageBlocked = false, coverage) {
  const matches = new Map();
  const checked = [];
  for (const page of pages) {
    if (!page.html || !page.html.trim()) continue;
    if (!checked.includes(page.page)) checked.push(page.page);
    const add = rule => {
      let finding = matches.get(rule.vendor);
      if (!finding) {
        finding = { vendor: rule.vendor, category: rule.category, evidence: [] };
        matches.set(rule.vendor, finding);
      }
      if (!finding.evidence.some(e => e.page === page.page && e.label === rule.label))
        finding.evidence.push({ page: page.page, label: rule.label, signal: rule.signal });
    };
    const obs = observations(page.html);
    for (const ref of obs.urls) {
      let url;
      try { url = new URL(ref, page.origin); } catch { continue; }
      if (url.protocol !== "https:" && url.protocol !== "http:") continue;
      if (url.username || url.password) continue;
      for (const rule of RULES) {
        const match = (rule.hosts.test(url.hostname) && rule.path.test(url.pathname))
          || (rule.cdn?.test(url.hostname) && rule.cdnPath?.test(url.pathname))
          || (rule.local && url.origin === page.origin && rule.local.test(url.pathname));
        if (match) add(rule);
      }
      if (url.hostname === "www.googletagmanager.com" && url.pathname === "/gtag/js") {
        const prefix = url.searchParams.get("id")?.match(/^(AW|G|GT)-[A-Z0-9]+$/i)?.[1]?.toUpperCase();
        if (prefix) add(googleSignal(prefix));
      }
    }
    for (const prefix of obs.configs) add(googleSignal(prefix));
    for (const tag of obs.tags) for (const rule of MARKUP_RULES) if (rule.test(tag)) add(rule);
  }
  // Shared suite loader does not prove either product; prefer product-specific evidence when present.
  if (matches.has("Yotpo") && (matches.has("Yotpo Reviews") || matches.has("Yotpo Loyalty & Referrals"))) matches.delete("Yotpo");
  const findings = [...matches.values()].map(f => ({
    ...f, signal: f.evidence.some(e => e.signal === "Integration") ? "Integration visible" : "Tracking only",
  })).sort((a,b) => a.vendor.localeCompare(b.vendor));
    const actualCoverage = coverage ?? { homepage: homepageBlocked ? "blocked" : checked.includes("homepage") ? "read" : "not_attempted", product: checked.includes("product page") ? "read" : "not_attempted" };
  const access = Object.values(actualCoverage);
  const failed = access.some(a => a === "blocked" || a === "unreachable" || a === "partial");
  const status = !checked.length
    ? access.includes("blocked") ? "blocked" : access.includes("unreachable") ? "unreachable" : "not_checked"
    : failed ? "partial" : findings.length ? "signals_found" : "no_signals";
  return { checked, findings, homepageBlocked, coverage: actualCoverage, status };
}

export function summarizeDiscovery(report, now = new Date()) {
  return {
    names: report.findings.map(item => item.vendor),
    checked: report.checked,
    coverage: report.coverage,
    status: report.status,
    registryVersion: REGISTRY_VERSION,
    observedAt: now.toISOString(),
  };
}

// The existing app round-trips scan summaries through the browser. Limit the new field
// to known public labels and bounded status metadata; never accept raw evidence or URLs.
export function sanitizeDiscoverySummary(value) {
  if (!value || typeof value !== "object") return undefined;
  const allowedNames = new Set([...RULES, ...MARKUP_RULES, googleSignal("AW"), googleSignal("G"), googleSignal("GT")].map(r => r.vendor));
  const names = Array.isArray(value.names) ? [...new Set(value.names.filter(n => typeof n === "string" && allowedNames.has(n)))].sort((a,b)=>a.localeCompare(b)) : [];
  const checked = Array.isArray(value.checked) ? [...new Set(value.checked.filter(p => p === "homepage" || p === "product page"))] : [];
  const accesses = new Set(["read", "blocked", "unreachable", "not_attempted", "partial"]);
  const coverage = {
    homepage: accesses.has(value.coverage?.homepage) ? value.coverage.homepage : "not_attempted",
    product: accesses.has(value.coverage?.product) ? value.coverage.product : "not_attempted",
  };
  const statuses = new Set(["blocked", "unreachable", "partial", "not_checked", "signals_found", "no_signals"]);
  if (!statuses.has(value.status)) return undefined;
  const time = typeof value.observedAt === "string" && value.observedAt.length < 32 ? new Date(value.observedAt) : new Date(NaN);
  if (!Number.isFinite(time.getTime())) return undefined;
  return { names, checked, coverage, status: value.status, registryVersion: REGISTRY_VERSION, observedAt: time.toISOString() };
}

// Private research workflow: return candidates, never classify them automatically.
// Don't retain URLs, query strings, account-specific path prefixes, inline code, or identifiers.
export function collectTechnologyCandidates(pages) {
  const candidates = new Map();
  const infrastructure = /^(?:cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com|ajax\.googleapis\.com|www\.gstatic\.com|fonts\.googleapis\.com|www\.google\.com|code\.jquery\.com|shop\.app)$/i;
  for (const page of pages) {
    for (const ref of observations(page.html || "").urls) {
      let url;
      try { url = new URL(ref, page.origin); } catch { continue; }
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) continue;
      if (RULES.some(rule => (rule.hosts.test(url.hostname) && rule.path.test(url.pathname)) || (rule.cdn?.test(url.hostname) && rule.cdnPath?.test(url.pathname)) || (rule.local && url.origin === page.origin && rule.local.test(url.pathname)))) continue;
      if (url.hostname === "www.googletagmanager.com" && url.pathname === "/gtag/js") continue;
      const name = url.pathname.split("/").pop() || "";
      if (!/^[a-z][a-z0-9_.-]{1,60}\.m?js$/i.test(name) || /[0-9]{5,}|[a-f0-9]{10,}|disable[-_.]?app|^[a-f0-9]+\.js$/i.test(name)) continue;
      if (url.hostname === "cdn.shopify.com") {
        const app = url.pathname.match(/^\/extensions\/[^/]+\/([a-z][a-z0-9-]{2,70})\/assets\//i)?.[1]?.replace(/-\d+$/, "");
        if (!app || /[0-9]{5,}|[a-f0-9]{10,}/i.test(app)) continue;
        candidates.set("app:" + app + ":" + name, { host: "cdn.shopify.com", app, asset: name });
      } else {
        if (infrastructure.test(url.hostname) || /(?:^|\.)bigcommerce\.com$/i.test(url.hostname) || url.origin === page.origin) continue;
        const originHost = new URL(page.origin).hostname.replace(/^www\./, "");
        if (url.hostname === originHost || url.hostname.endsWith("." + originHost)) continue;
        // Don't send merchant-specific subdomain IDs in a future external lookup.
        const host = url.hostname.replace(/[a-z0-9-]*\d{4,}[a-z0-9-]*\./gi, "");
        if (!host.includes(".") || host.length > 120) continue;
        candidates.set(host + ":" + name, { host, asset: name });
      }
      if (candidates.size >= 60) break;
    }
    if (candidates.size >= 60) break;
  }
  return [...candidates.values()];
}
