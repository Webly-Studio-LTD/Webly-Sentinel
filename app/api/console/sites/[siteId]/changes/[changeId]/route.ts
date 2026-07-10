import { NextResponse } from "next/server";
import {
  getChange,
  getSettings,
  getSiteFor,
  setChangeStatus,
  updateSettings,
} from "@/lib/console-db";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Change lifecycle actions.
 *   approve — "Schedule" in the UI: queue for the plugin (push-now semantics)
 *   revert  — ask the plugin to restore the prior value
 *   dismiss — throw a pending proposal away (status reverted, never applied)
 */
export async function PATCH(
  req: Request,
  { params }: { params: { siteId: string; changeId: string } },
) {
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
      // Approved-but-not-applied changes can simply be withdrawn
      const next = change.status === "approved" ? "reverted" : "revert_requested";
      await setChangeStatus(site.id, change.id, next as "reverted");
      // Any revert while in auto mode trips the kill switch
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
    console.error("[console:change]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Action failed" },
      { status: 502 },
    );
  }
}
