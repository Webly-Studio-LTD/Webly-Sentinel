// PageSpeed Insights (Lighthouse) — the same engine pagespeed.web.dev uses.
// Free public API; set PAGESPEED_API_KEY (Google Cloud, PageSpeed Insights API)
// for a proper per-project quota instead of the shared anonymous one.

export interface PerfOpportunity {
  id: string;
  title: string;
  description: string;
  savingsMs: number;
}

export interface PerfResult {
  strategy: "mobile" | "desktop";
  performance: number | null; // 0-100
  accessibility: number | null;
  bestPractices: number | null;
  seo: number | null;
  metrics: Record<string, { value: number; display: string }>; // lab metrics
  field: Record<string, { percentile: number; category: string }>; // CrUX field CWV
  opportunities: PerfOpportunity[];
}

const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];
const LAB_METRICS = [
  "largest-contentful-paint",
  "cumulative-layout-shift",
  "total-blocking-time",
  "first-contentful-paint",
  "speed-index",
];

function score(cat: { score?: number | null } | undefined): number | null {
  if (!cat || cat.score == null) return null;
  return Math.round(cat.score * 100);
}

export async function runPageSpeed(
  url: string,
  strategy: "mobile" | "desktop" = "mobile",
): Promise<PerfResult> {
  const params = new URLSearchParams({ url, strategy });
  for (const c of CATEGORIES) params.append("category", c);
  const key = process.env.PAGESPEED_API_KEY;
  if (key) params.set("key", key);

  const res = await fetch(
    `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params.toString()}`,
    { signal: AbortSignal.timeout(60_000) },
  );
  const data = await res.json();
  if (!res.ok || data.error) {
    const msg = data?.error?.message ?? `PageSpeed API ${res.status}`;
    throw new Error(
      /quota/i.test(msg)
        ? "PageSpeed daily quota hit — add a PAGESPEED_API_KEY for a higher free limit."
        : msg,
    );
  }

  const lh = data.lighthouseResult ?? {};
  const cats = lh.categories ?? {};
  const audits = lh.audits ?? {};

  const metrics: PerfResult["metrics"] = {};
  for (const m of LAB_METRICS) {
    const a = audits[m];
    if (a && typeof a.numericValue === "number") {
      metrics[m] = { value: a.numericValue, display: a.displayValue ?? "" };
    }
  }

  const opportunities: PerfOpportunity[] = Object.entries(audits)
    .filter(([, a]) => (a as { details?: { type?: string } }).details?.type === "opportunity")
    .map(([id, a]) => {
      const aud = a as {
        title?: string;
        description?: string;
        details?: { overallSavingsMs?: number };
      };
      return {
        id,
        title: aud.title ?? id,
        description: (aud.description ?? "").replace(/\[.*?\]\(.*?\)/g, "").trim(),
        savingsMs: Math.round(aud.details?.overallSavingsMs ?? 0),
      };
    })
    .filter((o) => o.savingsMs > 0)
    .sort((a, b) => b.savingsMs - a.savingsMs);

  const field: PerfResult["field"] = {};
  const fm = data.loadingExperience?.metrics ?? {};
  for (const [k, v] of Object.entries(fm)) {
    const val = v as { percentile?: number; category?: string };
    if (typeof val.percentile === "number") {
      field[k] = { percentile: val.percentile, category: val.category ?? "" };
    }
  }

  return {
    strategy,
    performance: score(cats.performance),
    accessibility: score(cats.accessibility),
    bestPractices: score(cats["best-practices"]),
    seo: score(cats.seo),
    metrics,
    field,
    opportunities,
  };
}
