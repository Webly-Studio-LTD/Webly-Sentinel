// Shared Search Console summary used by the standalone /search page and the
// console's per-site dashboard.

import { queryAnalytics, window28d, type GscRow } from "./gsc";

export interface GscTotals {
  clicks: number;
  impressions: number;
  ctr: number; // 0..1
  position: number; // impression-weighted average
}

export interface SearchSummary {
  window: { startDate: string; endDate: string };
  totals: GscTotals;
  prevTotals: GscTotals;
  trend: { date: string; clicks: number }[];
  topQueries: {
    query: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }[];
}

export function totalsOf(rows: GscRow[]): GscTotals {
  let clicks = 0;
  let impressions = 0;
  let posWeighted = 0;
  for (const r of rows) {
    clicks += r.clicks ?? 0;
    impressions += r.impressions ?? 0;
    posWeighted += (r.position ?? 0) * (r.impressions ?? 0);
  }
  return {
    clicks,
    impressions,
    ctr: impressions > 0 ? clicks / impressions : 0,
    position: impressions > 0 ? posWeighted / impressions : 0,
  };
}

export async function fetchSearchSummary(siteUrl: string): Promise<SearchSummary> {
  const current = window28d();
  const previous = window28d(28);

  const [byDate, prevByDate, topQueries] = await Promise.all([
    queryAnalytics({ ...current, dimensions: ["date"], rowLimit: 1000 }, siteUrl),
    queryAnalytics({ ...previous, dimensions: ["date"], rowLimit: 1000 }, siteUrl),
    queryAnalytics({ ...current, dimensions: ["query"], rowLimit: 10 }, siteUrl),
  ]);

  return {
    window: current,
    totals: totalsOf(byDate),
    prevTotals: totalsOf(prevByDate),
    trend: byDate.map((r) => ({ date: r.keys?.[0] ?? "", clicks: r.clicks ?? 0 })),
    topQueries: topQueries.map((r) => ({
      query: r.keys?.[0] ?? "",
      clicks: r.clicks ?? 0,
      impressions: r.impressions ?? 0,
      ctr: r.ctr ?? 0,
      position: r.position ?? 0,
    })),
  };
}

// ── Range summaries (console dashboard: month / 3 months / year / lifetime) ──

export interface RangePoint {
  label: string; // date (daily) or week-start date (bucketed)
  clicks: number;
  impressions: number;
}

export interface RangeSummary {
  window: { startDate: string; endDate: string };
  totals: GscTotals;
  /** Previous same-length window, or null when history can't cover it (lifetime). */
  prevTotals: GscTotals | null;
  trend: RangePoint[];
  bucket: "day" | "week";
  topQueries: SearchSummary["topQueries"];
  topPages: { page: string; clicks: number; impressions: number; ctr: number; position: number }[];
}

function windowOf(days: number, offsetDays = 0): { startDate: string; endDate: string } {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 3 - offsetDays); // GSC lags ~3 days
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { startDate: iso(start), endDate: iso(end) };
}

/** Sum daily rows into weekly buckets when a range is too long to read daily. */
function bucketTrend(rows: GscRow[], weekly: boolean): RangePoint[] {
  const daily = rows.map((r) => ({
    label: r.keys?.[0] ?? "",
    clicks: r.clicks ?? 0,
    impressions: r.impressions ?? 0,
  }));
  if (!weekly) return daily;
  const buckets: RangePoint[] = [];
  for (let i = 0; i < daily.length; i += 7) {
    const chunk = daily.slice(i, i + 7);
    buckets.push({
      label: chunk[0].label,
      clicks: chunk.reduce((s, d) => s + d.clicks, 0),
      impressions: chunk.reduce((s, d) => s + d.impressions, 0),
    });
  }
  return buckets;
}

export async function fetchRangeSummary(siteUrl: string, days: number): Promise<RangeSummary> {
  const current = windowOf(days);
  // GSC keeps ~16 months; a previous window only exists when 2×days fits inside
  const hasPrev = days * 2 <= 486;

  const [byDate, prevByDate, topQueries, topPages] = await Promise.all([
    queryAnalytics({ ...current, dimensions: ["date"], rowLimit: 1000 }, siteUrl),
    hasPrev
      ? queryAnalytics({ ...windowOf(days, days), dimensions: ["date"], rowLimit: 1000 }, siteUrl)
      : Promise.resolve(null),
    queryAnalytics({ ...current, dimensions: ["query"], rowLimit: 25 }, siteUrl),
    queryAnalytics({ ...current, dimensions: ["page"], rowLimit: 25 }, siteUrl),
  ]);

  return {
    window: current,
    totals: totalsOf(byDate),
    prevTotals: prevByDate ? totalsOf(prevByDate) : null,
    trend: bucketTrend(byDate, days > 90),
    bucket: days > 90 ? "week" : "day",
    topQueries: topQueries.map((r) => ({
      query: r.keys?.[0] ?? "",
      clicks: r.clicks ?? 0,
      impressions: r.impressions ?? 0,
      ctr: r.ctr ?? 0,
      position: r.position ?? 0,
    })),
    topPages: topPages.map((r) => ({
      page: (r.keys?.[0] ?? "").replace(/^https?:\/\/[^/]+/, "") || "/",
      clicks: r.clicks ?? 0,
      impressions: r.impressions ?? 0,
      ctr: r.ctr ?? 0,
      position: r.position ?? 0,
    })),
  };
}

/** Rule-based lead sentence for the simplified dashboard — plain English, no Google vocabulary. */
export function leadSentence(t: GscTotals, prev: GscTotals): string {
  const seenUp = prev.impressions > 0 && t.impressions > prev.impressions * 1.05;
  const visitedUp = prev.clicks > 0 && t.clicks > prev.clicks * 1.05;
  const lowCtr = t.impressions > 200 && t.ctr < 0.01;

  if (lowCtr) return "Google is showing you to people — they just aren't clicking yet.";
  if (seenUp && visitedUp) return "You're getting more visible on Google, and more people are clicking through.";
  if (seenUp) return "You're getting more visible on Google.";
  if (visitedUp) return "More people are finding their way to your site.";
  if (prev.impressions > 0 && t.impressions < prev.impressions * 0.9)
    return "A quieter month on Google — worth a content push.";
  return "Holding steady on Google this month.";
}
