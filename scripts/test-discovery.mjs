import assert from "node:assert/strict";
import { detectDiscovery, safeProductSample } from "../src/lib/discovery.mjs";

const origin = "https://store.example";
const page = (html, page = "homepage") => ({ page, origin, html });
const script = (url) => '<script src="' + url + '"></script>';
const fixture = [
  page([
    script("https://cdn.shopify.com/extensions/fake-id/cavaco-ai-192/assets/cavacoai.js"),
    script("/cdn/shop/t/1/assets/boost-pfs-init.js"),
    script("https://assets.fastsimon.com/sdk/latest/fast_simon_sdk.js"),
    script("//cdn.dynamicyield.com/api/demo/api_dynamic.js"),
    script("https://cdn.clerk.io/clerk.js"),
    script("https://cdn.jsdelivr.net/npm/algoliasearch@5/dist/algoliasearch.js"),
    script("//cnstrc.com/js/cust/example.js"),
    '<script>var p="//cdn.brcdn.com/v1/br-trk-test.js";</script>',
    '<script>const u="https://abc123.a.searchspring.io/api/search/search.json";</script>',
    script("https://js.klevu.com/core/v2/klevu.js"),
    script("https://connect.nosto.com/include/demo"),
    '<script>const u="https://api.rfksrv.com/search";</script>',
    script("https://eu1-config.doofinder.com/2.x/test.js"),
    script("https://static.cloud.coveo.com/shopify/v1/headless/commerce.esm.js"),
  ].join("")),
  page(script("https://cdn.rebuyengine.com/onsite/js/rebuy.js?shop=privatekey"), "product page"),
];
const result = detectDiscovery(fixture);
assert.equal(result.findings.length, 15);
assert.deepEqual(result.checked, ["homepage", "product page"]);
assert.equal(result.findings.find(x=>x.vendor==="Bloomreach Discovery").signal, "Tracking only");
assert.equal(result.findings.find(x=>x.vendor==="Constructor").signal, "Tracking only");
assert.equal(result.findings.find(x=>x.vendor==="Klevu").signal, "Integration visible");
assert.equal(result.findings.find(x=>x.vendor==="Rebuy").evidence[0].page, "product page");
assert.ok(!JSON.stringify(result).includes("privatekey"));
assert.equal(detectDiscovery([page('<p>Algolia Nosto Rebuy</p><a href="https://connect.nosto.com/include/foo">docs</a><!-- <script src="https://js.klevu.com/core/v2/klevu.js"></script> --><script type="application/ld+json">{"x":"https://connect.nosto.com/include/demo"}</script>' + script("https://js.klevu.com.bad.example/core/v2/klevu.js") + '<pre>' + script("https://js.klevu.com/core/v2/klevu.js") + '</pre>')]).status, "no_signals");
const deduped = detectDiscovery([page(script("//cnstrc.com/js/cust/a.js") + script("//cnstrc.com/js/cust/b.js")),page('<script>const s="https://ac.cnstrc.com/search";</script>',"product page")]);
assert.equal(deduped.findings.length, 1);
assert.equal(deduped.findings[0].evidence.length, 2);
assert.equal(deduped.findings[0].signal,"Integration visible");
assert.equal(detectDiscovery([page('<script>const markup = "<template>";</script>' + script("https://connect.nosto.com/include/demo"))]).findings[0].vendor, "Nosto");
assert.equal(detectDiscovery([]).status,"not_checked");
assert.equal(detectDiscovery([page("")]).status,"not_checked");
assert.equal(safeProductSample(origin,"https://evil.example/products/item"),null);
assert.equal(safeProductSample(origin,"/account"),null);
assert.equal(safeProductSample(origin,"/products/example?token=secret"),"https://store.example/products/example");
assert.equal(safeProductSample(origin,"/products/../admin"),null);
assert.equal(safeProductSample(origin,"https://store.example:8443/products/example"),null);
assert.equal(detectDiscovery([page(script("//cdn.searchspring.net/intellisuggest/is.min.js"))]).findings[0].signal, "Tracking only");
assert.equal(detectDiscovery([page(String.raw`<script>var urls=["https:\/\/connect.nosto.com\/include\/script\/shopify-demo.js"];</script>`)]).findings[0].vendor, "Nosto");
console.log("Discovery fixture checks passed (15 vendors, multi-vendor, tracking-only, negative, dedupe, unknown, URL safety).");
