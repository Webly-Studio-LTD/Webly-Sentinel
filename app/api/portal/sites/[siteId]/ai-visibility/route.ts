import { NextResponse } from "next/server";
import { clientCanAccess, latestAiVisibility } from "@/lib/console-db";
import { refreshAiVisibility } from "@/lib/ai-visibility";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 90;
export const dynamic = "force-dynamic";

export async function GET(_req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await clientCanAccess(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "No access to this site" }, { status: 403 });
  return NextResponse.json({ latest: await latestAiVisibility(site.id) });
}

export async function POST(_req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await clientCanAccess(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "No access to this site" }, { status: 403 });
  try {
    const latest = await refreshAiVisibility(site);
    return NextResponse.json({ latest });
  } catch (err) {
    console.error("[portal:ai-visibility]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI visibility run failed" },
      { status: 502 },
    );
  }
}
