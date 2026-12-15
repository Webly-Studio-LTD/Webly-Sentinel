import { NextResponse } from "next/server";
import { getChange, getSiteFor } from "@/lib/console-db";
import { handleChangeAction } from "@/lib/change-actions";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Change lifecycle actions. For webly_git sites, approve/revert apply to the
 * repo in-process; for WordPress sites they queue for the plugin.
 */
export async function PATCH(
  req: Request,
  props: { params: Promise<{ siteId: string; changeId: string }> }
) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  let action: unknown;
  try {
    ({ action } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const change = await getChange(site.id, params.changeId);
  if (!change) return NextResponse.json({ error: "Change not found" }, { status: 404 });

  try {
    const result = await handleChangeAction(site, change, action);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true, status: result.status, ref: result.ref });
  } catch (err) {
    console.error("[console:change]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Action failed" },
      { status: 502 },
    );
  }
}
