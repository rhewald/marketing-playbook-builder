// Internal, explicit research run. No CRM writes, no AI, no external technology lookup.
// Usage: npm run research:tech -- --out research.json example.com another.example
// Keep a batch small; preserve every attempted domain and access state.
import { writeFile } from "node:fs/promises";
import { scanStore, normalizeUrl } from "../src/lib/scan";
import { REGISTRY_VERSION, type DiscoveryResult, type DiscoverySummary } from "../src/lib/discovery.mjs";

type Candidate = { host: string; app?: string; asset: string };
type Record = { domain: string; source: "public storefront"; platform?: string; scan?: DiscoverySummary; evidence?: DiscoveryResult; candidateCount: number; status: string };

async function main() {
  const argv = process.argv.slice(2);
  const outIndex = argv.indexOf("--out");
  const file = outIndex < 0 ? undefined : argv[outIndex + 1];
  if (outIndex >= 0 && (!file || file.startsWith("-"))) throw Error("Specify an output file");
  if (outIndex >= 0) argv.splice(outIndex,2);
  if (!argv.length || argv.length > 25 || argv.some(x=>x.startsWith("-"))) throw Error("Supply 1–25 store domains and optionally --out FILE");
  const domains = new Map<string,string>();
  for (const input of argv) {
    const url = normalizeUrl(input);
    if (!url) throw Error("Provide public store domains only");
    domains.set(url.hostname.replace(/^www\./,""),url.hostname);
  }
  const rows: Record[] = [];
  const queue = new Map<string, Candidate & { observedOn: string[] }>();
  for (const [domain,host] of domains) {
    try {
      let evidence: DiscoveryResult | undefined, candidates: Candidate[] = [];
      const scan = await scanStore(host,12000,null,(data,unknown)=>{ evidence=data; candidates=unknown; });
      rows.push({domain,source:"public storefront",platform:scan.platform,scan:scan.discovery,evidence,candidateCount:candidates.length,status:scan.discovery?.status ?? "not_checked"});
      for (const candidate of candidates) {
        const key=[candidate.host,candidate.app ?? "",candidate.asset].join("|");
        const existing=queue.get(key) ?? {...candidate,observedOn:[]};
        if (!existing.observedOn.includes(domain)) existing.observedOn.push(domain);
        queue.set(key,existing);
      }
    } catch {
      rows.push({domain,source:"public storefront",candidateCount:0,status:"unreachable"});
    }
  }
  const result = { registryVersion:REGISTRY_VERSION, generatedAt:new Date().toISOString(), stores:rows,
    reviewQueue:[...queue.values()].sort((a,b)=>b.observedOn.length-a.observedOn.length || a.host.localeCompare(b.host)).map(c=>({...c,status:"candidate",reviewRequired:true})) };
  const output=JSON.stringify(result,null,2)+"\n";
  if (file) await writeFile(file,output,{flag:"wx"}); else process.stdout.write(output);
}
main().catch(e=>{console.error(e instanceof Error?e.message:"Research run failed");process.exitCode=1});
