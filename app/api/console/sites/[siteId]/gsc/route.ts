import { NextResponse } from "next/server";
import { getSiteFor, upsertSnapshot } from "@/lib/console-db";
import { fetchRangeSummary } from "@/lib/gsc-summary";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const RANGES: Record<string, number> = {
  "28d": 28, // Month
  "90d": 90, // 3 months
  "12m": 365, // Year
  "16m": 486, // Lifetime — GSC keeps ~16 months, this is the honest maximum
};

export async function GET(req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });
  if (!site.property_string) {
    return NextResponse.json({ error: "Search Console is not connected" }, { status: 409 });
  }

  const rangeKey = new URL(req.url).searchParams.get("range") ?? "28d";
  const days = RANGES[rangeKey];
  if (!days) return NextResponse.json({ error: "Unknown range" }, { status: 400 });

  try {
    const summary = await fetchRangeSummary(site.property_string, days);

    // Keep the daily snapshot habit alive on month loads (idempotent per day)
    if (rangeKey === "28d") {
      await upsertSnapshot(site.id, {
        date: summary.window.endDate,
        clicks: summary.totals.clicks,
        impressions: summary.totals.impressions,
        ctr: summary.totals.ctr,
        position: summary.totals.position,
        top_queries: summary.topQueries.slice(0, 10),
      }).catch(() => {});
    }

    return NextResponse.json({ range: rangeKey, ...summary });
  } catch (err) {
    console.error("[console:gsc-range]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Search Console query failed" },
      { status: 502 },
    );
  }
}
