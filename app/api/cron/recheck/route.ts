import { NextResponse } from "next/server";
import { listAllSites } from "@/lib/console-db";
import { recheckTasks } from "@/lib/task-service";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Daily task re-check across every site. Vercel Cron calls this with the
 * CRON_SECRET as a Bearer token; nothing else can trigger it. Auto tasks
 * complete themselves here with no human in the loop.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const authed =
    secret &&
    (req.headers.get("authorization") === `Bearer ${secret}` ||
      new URL(req.url).searchParams.get("secret") === secret);
  if (!authed) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });

  const sites = await listAllSites();
  let completed = 0;
  const results: { url: string; completed: number; open: number; fetched: boolean }[] = [];

  // Sequential + best-effort: one failing site never blocks the rest
  for (const site of sites) {
    try {
      const r = await recheckTasks(site.id, site.url);
      completed += r.completed;
      results.push({ url: site.url, ...r });
    } catch (err) {
      console.error(`[cron:recheck] ${site.url}`, err);
      results.push({ url: site.url, completed: 0, open: 0, fetched: false });
    }
  }

  return NextResponse.json({ ok: true, sites: sites.length, completed, results });
}
