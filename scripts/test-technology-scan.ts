import assert from "node:assert/strict";
import { scanStore, normalizeUrl } from "../src/lib/scan";
import { detectSegments } from "../src/lib/segments";
import { generatePlaybook } from "../src/lib/rules";
import { buildEssentials } from "../src/lib/essentials";
import { sanitizeDiscoverySummary } from "../src/lib/discovery.mjs";
import type { Answers } from "../src/lib/types";

const realFetch = globalThis.fetch;
const requests: { host: string; path: string }[] = [];
const html = (body: string, status = 200) => new Response(body, { status, headers: { "content-type": "text/html" } });
const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
const item = { id: 100, title: "A product", handle: "product-one", product_type: "Shoes", variants: [{price:"20.00"}], tags: ["color-blue"] };
const answers: Answers = { revenueBand: "5-30m", growthGoal: "10-25", priorities: "", maxDiscount: "15", adBudget: "5-20k", monthOffer: null };

async function main() {
  globalThis.fetch = async (input: RequestInfo | URL) => {
    const u = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    requests.push({host:u.hostname, path:u.pathname + u.search});
    if (u.pathname === "/products.json") {
      if (u.hostname === "blocked.example") return json({products:Array.from({length:250},(_,i)=>({...item,id:i+1,handle:"product-"+i}))});
      if (u.hostname === "empty.example" || u.hostname === "timeout.example" || u.hostname === "challenge.example") return json({products:[]});
      return json({products:[item]});
    }
    if (u.pathname === "/collections.json") return json({collections:[]});
    if (u.pathname === "/") {
      if (u.hostname === "blocked.example") { await new Promise(r=>setTimeout(r,10)); return html("Access Denied",403); }
      if (u.hostname === "challenge.example") return html("<html><title>Just a moment...</title></html>");
      if (u.hostname === "timeout.example") throw new DOMException("Timed out","TimeoutError");
      if (u.hostname === "empty.example") return html("<html><p>We sell products with Klaviyo</p></html>");
      if (u.hostname === "detected.example" || u.hostname === "partial.example") return html('<html><script src="https://static.klaviyo.com/onsite/js/demo/klaviyo.js"></script><script src="https://www.googletagmanager.com/gtm.js?id=GTM-DUMMY"></script><script src="https://cdn.attn.tv/demo/dtag.js"></script><script src="https://unknown.example/vendor/loader.js?customer_key=private"></script></html>');
      if (u.hostname === "redirect.example") return new Response("",{status:302,headers:{location:"https://unrelated.example/"}});
    }
    if (u.pathname === "/products/product-one") {
      if (u.hostname === "partial.example") return html("Blocked",403);
      return html('<html><script src="https://cdn.rebuyengine.com/onsite/js/rebuy.js"></script></html>');
    }
    throw Error("Unexpected mock fetch: "+u.href);
  };
  let internal: any;
  const [a,b,c,d,e,f,g] = await Promise.all([
    scanStore("blocked.example", 4000),
    scanStore("detected.example", 4000, null, (evidence,candidates)=>{internal={evidence,candidates}}),
    scanStore("empty.example", 4000),
    scanStore("timeout.example", 4000),
    scanStore("challenge.example", 4000),
    scanStore("partial.example", 4000),
    scanStore("redirect.example", 4000),
  ]);
  assert.equal(a.discovery?.status,"blocked");
  assert.equal(a.discovery?.coverage.homepage,"blocked");
  assert.equal(a.discovery?.names.length,0);
  assert.equal(a.reachable,true); // a separate product feed succeeded.
  assert.equal(a.productCount,250);
  assert.equal(a.productCountCapped,true);
  assert.equal(a.diag?.["/"],"403");
  assert.equal(b.diag?.["/"],"200");
  assert.deepEqual(b.discovery?.names,["Attentive","Google Tag Manager","Klaviyo","Rebuy"]);
  assert.equal(b.discovery?.status,"signals_found");
  assert.deepEqual(b.discovery?.coverage,{homepage:"read",product:"read"});
  assert.deepEqual(b.tools.ads,[]); // GTM is not proof of Ads.
  assert.equal(b.tools.sms,"Attentive"); // observation only; see planner below.
  assert.equal(c.discovery?.status,"no_signals"); assert.deepEqual(c.discovery?.names,[]);
  assert.equal(d.discovery?.status,"unreachable");
  assert.equal(e.discovery?.status,"blocked");
  assert.equal(f.discovery?.status,"partial");
  assert.equal(f.discovery?.coverage.product,"blocked");
  assert.ok(f.discovery?.names.includes("Klaviyo"));
  assert.equal(g.discovery?.status,"unreachable");
  assert.ok(!requests.some(x=>x.host==="unrelated.example"));
  assert.ok(!requests.some(x=>x.host==="blocked.example" && /page=[234]|\/products\//.test(x.path)));
  assert.ok(internal.evidence.findings[0].evidence.length);
  assert.ok(internal.candidates.some((x:any)=>x.host==="unknown.example" && x.asset==="loader.js"));
  assert.ok(!JSON.stringify(internal).includes("customer_key"));
  assert.ok(!JSON.stringify(b.discovery).includes("evidence") && !JSON.stringify(b.discovery).includes("category") && !JSON.stringify(b.discovery).includes("unknown.example"));
  const clean = sanitizeDiscoverySummary({...b.discovery,names:["Klaviyo","Klaviyo","Fake vendor"],evidence:[{key:"hidden"}]});
  assert.deepEqual(clean?.names,["Klaviyo"]);assert.ok(!JSON.stringify(clean).includes("hidden"));
  for (const scan of [a,b,c,d,e,f]) {
    const seg=detectSegments(scan)[0];
    const plan=generatePlaybook("fixture",scan,answers,seg,"AUTO",new Date("2026-12-22T00:00:00Z"),null);
    assert.equal(plan.store.discovery?.status,scan.discovery?.status);
    assert.equal(plan.month.channels.emailSms.sms,0);
    assert.equal(plan.month.channels.emailSms.smsGap,true);
    assert.ok(!plan.year.targets.some(x=>/Add SMS|Add email automation/.test(x.value)));
    const essentials = JSON.stringify(buildEssentials(plan));
    assert.ok(!essentials.includes("Meta ✓") && !essentials.includes("Google ✓"));
    assert.ok(!essentials.includes("Not found, add it") && !essentials.includes("Not found, set up") && !essentials.includes("Needs an email tool"));
    delete plan.store.discovery; // older saved playbook still renders.
    assert.ok(buildEssentials(plan).length);
  }
  assert.equal(normalizeUrl("http://127.0.0.1"),null);
  assert.equal(normalizeUrl("https://example.com:8443"),null);
  assert.equal(normalizeUrl("https://user:secret@example.com"),null);
  console.log("Integration checks passed: concurrent blocked/detected scans, no-match, unreachable, challenge, PDP partial, redirect constraint, privacy, older plans, and channel readiness.");
}
main().finally(()=>{globalThis.fetch=realFetch}).catch(error=>{console.error(error);process.exitCode=1});
