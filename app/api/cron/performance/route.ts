import { NextResponse } from "next/server";
import { listAllSites } from "@/lib/console-db";
import { refreshPerformance } from "@/lib/perf-service";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

/**
 * Weekly PageSpeed run across every site. Refreshes scores and reconciles the
 * Speed tasks (auto-completing resolved opportunities). Auth via CRON_SECRET.
 * Needs PAGESPEED_API_KEY in production for reliable quota.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authed =
    secret &&
    (req.headers.get("authorization") === `Bearer ${secret}` ||
      new URL(req.url).searchParams.get("secret") === secret);
  if (!authed) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const sites = await listAllSites();
  const results: { url: string; ok: boolean; error?: string }[] = [];
  for (const site of sites) {
    try {
      await refreshPerformance(site.id, site.url, "mobile");
      results.push({ url: site.url, ok: true });
    } catch (err) {
      console.error(`[cron:performance] ${site.url}`, err);
      results.push({ url: site.url, ok: false, error: err instanceof Error ? err.message : "failed" });
    }
  }
  return NextResponse.json({ ok: true, sites: sites.length, results });
}
