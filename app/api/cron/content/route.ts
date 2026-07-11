import { NextResponse } from "next/server";
import { listScheduledContentSites } from "@/lib/console-db";
import { runContentForSite } from "@/lib/blog-scheduler";

export const runtime = "nodejs";
export const maxDuration = 300;
export const dynamic = "force-dynamic";

/**
 * Autonomous content cron. Daily every day; weekly sites only on Mondays.
 * Generates one blog post per opted-in site. Auth via CRON_SECRET.
 * (Deployed: needs Anthropic API credits — the local CLI fallback is dev-only.)
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authed =
    secret &&
    (req.headers.get("authorization") === `Bearer ${secret}` ||
      new URL(req.url).searchParams.get("secret") === secret);
  if (!authed) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const cadences: ("daily" | "weekly")[] = ["daily"];
  // Weekly sites fire on Monday (UTC). Date.now() is unavailable in some
  // sandboxes but this runs in the Node runtime where it's fine.
  if (new Date().getUTCDay() === 1) cadences.push("weekly");

  const results = [];
  for (const cadence of cadences) {
    for (const site of await listScheduledContentSites(cadence)) {
      try {
        results.push(await runContentForSite(site));
      } catch (err) {
        console.error(`[cron:content] ${site.url}`, err);
        results.push({
          site: site.url,
          status: "skipped" as const,
          reason: err instanceof Error ? err.message : "failed",
        });
      }
    }
  }
  return NextResponse.json({ ok: true, results });
}
