import { NextResponse } from "next/server";
import {
  currentAuthMode,
  isGscConfigured,
  listSites,
  queryAnalytics,
  serviceAccountEmail,
  window28d,
  type GscRow,
} from "@/lib/gsc";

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

export async function GET(req: Request) {
  const configured = await isGscConfigured();
  if (!configured) {
    return NextResponse.json({ connected: false, configured: false });
  }

  const authMode = await currentAuthMode();
  if (!authMode) {
    // OAuth client configured but consent not completed yet
    return NextResponse.json({ connected: false, configured: true });
  }

  // Optional ?site= override — must be a property the credentials can see
  const sites = await listSites();
  const requested = new URL(req.url).searchParams.get("site");
  const siteUrl =
    requested && sites.includes(requested) ? requested : process.env.GSC_SITE_URL!;

  try {
    const current = window28d();
    const previous = window28d(28);

    const [byDate, prevByDate, topQueries] = await Promise.all([
      queryAnalytics({ ...current, dimensions: ["date"], rowLimit: 1000 }, siteUrl),
      queryAnalytics({ ...previous, dimensions: ["date"], rowLimit: 1000 }, siteUrl),
      queryAnalytics({ ...current, dimensions: ["query"], rowLimit: 10 }, siteUrl),
    ]);

    return NextResponse.json({
      connected: true,
      configured: true,
      authMode,
      siteUrl,
      sites,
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
    const status = (err as { response?: { status?: number }; code?: number }).response?.status ??
      (err as { code?: number }).code;

    if (status === 403) {
      const email = (await serviceAccountEmail()) ?? "the connected account";
      return NextResponse.json(
        {
          error: `Google refused access to ${siteUrl} (403). Add ${email} as a Restricted user: Search Console → Settings → Users and permissions.`,
        },
        { status: 502 },
      );
    }
    const message = err instanceof Error ? err.message : "Search Console query failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
