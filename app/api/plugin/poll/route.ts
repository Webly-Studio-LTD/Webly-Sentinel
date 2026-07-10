import { NextResponse } from "next/server";
import {
  getSiteByPluginToken,
  listApprovedChanges,
  listRevertRequested,
  updateSite,
} from "@/lib/console-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The WordPress plugin polls this with its per-site token. Pull model: the
 * plugin fetches work; Sentinal never gets credentials to the WP site.
 * Returns approved changes (capped at 10 per poll) and requested reverts.
 */
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token || !/^[0-9a-f-]{36}$/i.test(token)) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }
  const site = await getSiteByPluginToken(token);
  if (!site) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

  // First successful poll marks the WP channel as connected
  if (!site.wp_connected) await updateSite(site.id, { wp_connected: true });

  const [approved, reverts] = await Promise.all([
    listApprovedChanges(site.id),
    listRevertRequested(site.id),
  ]);

  return NextResponse.json({
    site: site.url,
    changes: approved.map((c) => ({
      id: c.id,
      kind: c.kind,
      target: c.target,
      after: c.after,
    })),
    reverts: reverts.map((c) => ({
      id: c.id,
      kind: c.kind,
      target: c.target,
      before: c.before, // the value to restore
    })),
  });
}
