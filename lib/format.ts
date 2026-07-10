// Metric formatting shared by the search dashboard.
// These are MEASURED numbers (Search Console) — they never carry est. tags.

export interface Delta {
  label: string; // e.g. "+12%" or "−1.2"
  good: boolean;
  arrow: "▲" | "▼";
}

/** Percentage delta for clicks / impressions / CTR — up is good. */
export function formatCountDelta(current: number, previous: number): Delta | null {
  if (previous <= 0) return null;
  const pct = ((current - previous) / previous) * 100;
  if (!isFinite(pct) || Math.abs(pct) < 0.5) return null;
  const up = pct > 0;
  return {
    label: `${up ? "+" : "−"}${Math.abs(pct).toFixed(0)}%`,
    good: up,
    arrow: up ? "▲" : "▼",
  };
}

/**
 * Average-position delta — LOWER is better, so a decrease renders as
 * improvement (good / up-arrow). Keep this logic here and nowhere else.
 */
export function formatPositionDelta(current: number, previous: number): Delta | null {
  if (previous <= 0 || current <= 0) return null;
  const change = current - previous; // negative = climbed
  if (Math.abs(change) < 0.1) return null;
  const improved = change < 0;
  return {
    label: `${improved ? "−" : "+"}${Math.abs(change).toFixed(1)}`,
    good: improved,
    arrow: improved ? "▲" : "▼",
  };
}

/**
 * Simple-view rank translation: position → "Page N", with a climbing flag
 * when position improved (lower) vs the previous period.
 */
export function formatRankPage(
  position: number,
  prevPosition: number,
): { page: string; climbing: boolean } {
  return {
    page: `Page ${Math.max(1, Math.ceil(position / 10))}`,
    climbing: prevPosition > position,
  };
}

export const fmtInt = (n: number) => Math.round(n).toLocaleString("en-US");
export const fmtCtr = (ctr: number) => `${(ctr * 100).toFixed(1)}%`;
export const fmtPos = (p: number) => p.toFixed(1);
