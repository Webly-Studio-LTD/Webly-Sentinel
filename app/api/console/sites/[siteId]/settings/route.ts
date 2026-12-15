import { NextResponse } from "next/server";
import { getSettings, getSiteFor, updateSettings, updateSite } from "@/lib/console-db";
import { listSites as listGscProperties } from "@/lib/gsc";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function PATCH(req: Request, props0: { params: Promise<{ siteId: string }> }) {
  const params = await props0.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    // Connect / change the Search Console property (validated against what
    // the service account can actually see)
    if (typeof body.property_string === "string") {
      const props = await listGscProperties();
      if (!props.includes(body.property_string)) {
        return NextResponse.json(
          { error: "That property isn't visible to the Sentinel service account yet" },
          { status: 400 },
        );
      }
      await updateSite(site.id, { property_string: body.property_string, gsc_connected: true });
    }
    if (body.property_string === null) {
      await updateSite(site.id, { property_string: null, gsc_connected: false });
    }

    // Write channel (wordpress | webly_git) + local repo path for the git channel
    if (body.write_channel === "wordpress" || body.write_channel === "webly_git") {
      await updateSite(site.id, { write_channel: body.write_channel });
    }
    if (typeof body.git_repo_path === "string") {
      await updateSite(site.id, { git_repo_path: body.git_repo_path.trim() || null });
    }
    if (typeof body.git_push === "boolean") {
      await updateSite(site.id, { git_push: body.git_push });
    }
    if (typeof body.git_branch === "string" && body.git_branch.trim()) {
      await updateSite(site.id, { git_branch: body.git_branch.trim() });
    }

    const settingsPatch: Record<string, boolean> = {};
    for (const key of ["pro_view", "master_lock", "auto_paused"] as const) {
      if (typeof body[key] === "boolean") settingsPatch[key] = body[key] as boolean;
    }
    // Turning the master lock back ON always un-pauses auto mode cleanly
    if (settingsPatch.master_lock === true) settingsPatch.auto_paused = false;
    if (Object.keys(settingsPatch).length) await updateSettings(site.id, settingsPatch);

    return NextResponse.json({ ok: true, settings: await getSettings(site.id) });
  } catch (err) {
    console.error("[console:settings]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Save failed" },
      { status: 502 },
    );
  }
}
