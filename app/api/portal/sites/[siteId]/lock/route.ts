import { NextResponse } from "next/server";
import { clientCanAccess, getSettings, updateSettings } from "@/lib/console-db";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * The client's auto-approval switch. This is the master lock, presented to the
 * client as "auto-approve changes":
 *   autoApprove = true  → master_lock OFF (changes publish automatically)
 *   autoApprove = false → master_lock ON  (changes wait in their approvals)
 */
export async function PATCH(req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await clientCanAccess(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "No access to this site" }, { status: 403 });

  let autoApprove: unknown;
  try {
    ({ autoApprove } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (typeof autoApprove !== "boolean") {
    return NextResponse.json({ error: "autoApprove must be a boolean" }, { status: 400 });
  }

  // Turning auto-approval back OFF (lock ON) also clears any kill-switch pause
  const patch: { master_lock: boolean; auto_paused?: boolean } = { master_lock: !autoApprove };
  if (!autoApprove) patch.auto_paused = false;
  await updateSettings(site.id, patch);

  return NextResponse.json({ ok: true, settings: await getSettings(site.id) });
}
