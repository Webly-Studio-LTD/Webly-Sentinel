import { NextResponse } from "next/server";
import { clientCanAccess, getChange } from "@/lib/console-db";
import { handleChangeAction } from "@/lib/change-actions";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Client-facing change actions — same logic as the operator route, scoped to a
// site the client has been granted. Webly-git sites apply in-process.
export async function PATCH(
  req: Request,
  props: { params: Promise<{ siteId: string; changeId: string }> }
) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await clientCanAccess(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "No access to this site" }, { status: 403 });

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
    console.error("[portal:change]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Action failed" },
      { status: 502 },
    );
  }
}
