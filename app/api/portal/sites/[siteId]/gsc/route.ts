import { NextResponse } from "next/server";
import { clientCanAccess } from "@/lib/console-db";
import { fetchRangeSummary } from "@/lib/gsc-summary";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const RANGES: Record<string, number> = { "28d": 28, "90d": 90, "12m": 365, "16m": 486 };

export async function GET(req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await clientCanAccess(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "No access to this site" }, { status: 403 });
  if (!site.property_string) {
    return NextResponse.json({ error: "Search Console is not connected yet" }, { status: 409 });
  }

  const days = RANGES[new URL(req.url).searchParams.get("range") ?? "28d"];
  if (!days) return NextResponse.json({ error: "Unknown range" }, { status: 400 });

  try {
    const summary = await fetchRangeSummary(site.property_string, days);
    return NextResponse.json(summary);
  } catch (err) {
    console.error("[portal:gsc]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Search Console query failed" },
      { status: 502 },
    );
  }
}
