import type { DiscoverySummary } from "@/lib/discovery.mjs";

export function DiscoveryReport({ discovery }: { discovery?: DiscoverySummary }) {
  const names = discovery && Array.isArray(discovery.names)
    ? [...new Set(discovery.names.filter(name => typeof name === "string"))]
    : [];
  const readable = discovery && !["not_checked","blocked","unreachable"].includes(discovery.status);
  return (
    <section className="stack gap-8" aria-label="Technologies detected" style={{ fontSize: 14 }}>
      <span className="k">Technologies detected</span>
      {!discovery ? (
        <p className="quiet">Run a fresh scan to check your technology stack.</p>
      ) : discovery.status === "blocked" ? (
        <p className="quiet"><b>Blocked:</b> the storefront denied our public scan.</p>
      ) : discovery.status === "unreachable" || discovery.status === "not_checked" ? (
        <p className="quiet"><b>Couldn't reach site:</b> technology scan unavailable.</p>
      ) : (
        <>
          {discovery.status === "partial" ? <p className="quiet"><b>Partial scan:</b> one or more storefront pages were blocked or unavailable.</p> : null}
          {!names.length ? (
            <p>No recognized technology detected in the pages checked.</p>
          ) : (
            <div className="row gap-8" style={{ flexWrap: "wrap" }}>
              {names.map(name => <span key={name} style={{ border: "1px solid var(--line)", borderRadius: 6, padding: "4px 8px" }}>{name}</span>)}
            </div>
          )}
        </>
      )}
      {readable ? <p className="quiet" style={{ fontSize: 12 }}>Observed {discovery.observedAt.slice(0,10)} on {discovery.checked.join(" and ")}. Public storefront signals only; a tool may be inactive or not visible.</p> : null}
    </section>
  );
}
