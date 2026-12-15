import { NextResponse } from "next/server";
import { clientCanAccess, latestPerformance } from "@/lib/console-db";
import { refreshPerformance } from "@/lib/perf-service";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 90;
export const dynamic = "force-dynamic";

function strat(req: Request): "mobile" | "desktop" {
  return new URL(req.url).searchParams.get("strategy") === "desktop" ? "desktop" : "mobile";
}

export async function GET(req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await clientCanAccess(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "No access to this site" }, { status: 403 });
  return NextResponse.json({ latest: await latestPerformance(site.id, strat(req)) });
}

export async function POST(req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await clientCanAccess(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "No access to this site" }, { status: 403 });
  try {
    const latest = await refreshPerformance(site.id, site.url, strat(req));
    return NextResponse.json({ latest });
  } catch (err) {
    console.error("[portal:performance]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "PageSpeed run failed" },
      { status: 502 },
    );
  }
}
