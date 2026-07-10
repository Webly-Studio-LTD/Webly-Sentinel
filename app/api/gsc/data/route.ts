import { NextResponse } from "next/server";
import { isGscConfigured, queryAnalytics, window28d, type GscRow } from "@/lib/gsc";
import { getRefreshToken } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface GscTotals {
  clicks: number;
  impressions: number;
  ctr: number; // 0..1
  position: number; // impression-weighted average
}

function totals(rows: GscRow[]): GscTotals {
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

export async function GET() {
  if (!isGscConfigured()) {
    return NextResponse.json({ connected: false, configured: false });
  }
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    return NextResponse.json({ connected: false, configured: true });
  }

  try {
    const current = window28d();
    const previous = window28d(28);

    const [byDate, prevByDate, topQueries] = await Promise.all([
      queryAnalytics(refreshToken, { ...current, dimensions: ["date"], rowLimit: 1000 }),
      queryAnalytics(refreshToken, { ...previous, dimensions: ["date"], rowLimit: 1000 }),
      queryAnalytics(refreshToken, { ...current, dimensions: ["query"], rowLimit: 10 }),
    ]);

    return NextResponse.json({
      connected: true,
      configured: true,
      siteUrl: process.env.GSC_SITE_URL,
      window: current,
      totals: totals(byDate),
      prevTotals: totals(prevByDate),
      trend: byDate.map((r) => ({ date: r.keys?.[0] ?? "", clicks: r.clicks ?? 0 })),
      topQueries: topQueries.map((r) => ({
        query: r.keys?.[0] ?? "",
        clicks: r.clicks ?? 0,
        impressions: r.impressions ?? 0,
        ctr: r.ctr ?? 0,
        position: r.position ?? 0,
      })),
    });
  } catch (err) {
    console.error("[gsc:data]", err);
    const message = err instanceof Error ? err.message : "Search Console query failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
