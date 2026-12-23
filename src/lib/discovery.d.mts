export type DiscoveryPage = { page: "homepage" | "product page"; origin: string; html: string };
export type DiscoverySignal = "Integration" | "Tracking only";
export interface DiscoveryEvidence { page: DiscoveryPage["page"]; label: string; signal: DiscoverySignal }
export interface DiscoveryFinding { vendor: string; category: string; evidence: DiscoveryEvidence[]; signal: "Integration visible" | "Tracking only" }
export type PageAccess = "read" | "blocked" | "unreachable" | "partial" | "not_attempted";
export type DiscoveryStatus = "blocked" | "unreachable" | "partial" | "not_checked" | "signals_found" | "no_signals";
export interface DiscoveryCoverage { homepage: PageAccess; product: PageAccess }
export interface DiscoverySummary { names: string[]; checked: DiscoveryPage["page"][]; coverage: DiscoveryCoverage; status: DiscoveryStatus; registryVersion: string; observedAt: string }
export interface DiscoveryResult { checked: DiscoveryPage["page"][]; findings: DiscoveryFinding[]; homepageBlocked?: boolean; coverage: DiscoveryCoverage; status: DiscoveryStatus }
export function detectDiscovery(pages: DiscoveryPage[], homepageBlocked?: boolean, coverage?: DiscoveryCoverage): DiscoveryResult;
export function safeProductSample(origin: string, candidate: string): string | null;
export function collectTechnologyCandidates(pages: DiscoveryPage[]): { host: string; app?: string; asset: string }[];
export const REGISTRY_VERSION: string;
export function summarizeDiscovery(report: DiscoveryResult, now?: Date): DiscoverySummary;
export function sanitizeDiscoverySummary(value: unknown): DiscoverySummary | undefined;
export function isBlockedHtml(text: string): boolean;
