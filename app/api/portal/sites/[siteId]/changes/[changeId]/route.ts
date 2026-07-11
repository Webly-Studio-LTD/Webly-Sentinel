import { NextResponse } from "next/server";
import {
  clientCanAccess,
  getChange,
  getSettings,
  setChangeStatus,
  updateSettings,
} from "@/lib/console-db";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Client-facing change actions — identical semantics to the operator route,
// but scoped to a site the client has been granted.
export async function PATCH(
  req: Request,
  { params }: { params: { siteId: string; changeId: string } },
) {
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
    if (action === "approve") {
      if (change.status !== "pending") {
        return NextResponse.json({ error: `Can't approve a ${change.status} change` }, { status: 409 });
      }
      await setChangeStatus(site.id, change.id, "approved");
      return NextResponse.json({ ok: true, status: "approved" });
    }
    if (action === "revert") {
      if (change.status !== "published" && change.status !== "approved") {
        return NextResponse.json({ error: `Can't revert a ${change.status} change` }, { status: 409 });
      }
      const next = change.status === "approved" ? "reverted" : "revert_requested";
      await setChangeStatus(site.id, change.id, next as "reverted");
      const settings = await getSettings(site.id);
      if (!settings.master_lock) await updateSettings(site.id, { auto_paused: true });
      return NextResponse.json({ ok: true, status: next });
    }
    if (action === "dismiss") {
      if (change.status !== "pending") {
        return NextResponse.json({ error: `Can't dismiss a ${change.status} change` }, { status: 409 });
      }
      await setChangeStatus(site.id, change.id, "reverted");
      return NextResponse.json({ ok: true, status: "reverted" });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("[portal:change]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Action failed" },
      { status: 502 },
    );
  }
}
