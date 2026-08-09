import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  getDraft,
  getSettings,
  getSiteFor,
  listChanges,
  recentChangeCount,
  updateDraft,
  updateSettings,
} from "@/lib/console-db";
import { applyApprovedWebly } from "@/lib/apply";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

const MAX_OPEN_CHANGES = 10;

/**
 * Queue a generated draft for WordPress: creates a kind=content change that
 * the plugin turns into a WP DRAFT post (never a live publish — pressing
 * Publish inside WordPress stays a human act).
 */
export async function POST(
  _req: Request,
  { params }: { params: { siteId: string; draftId: string } },
) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  const draft = await getDraft(site.id, params.draftId);
  if (!draft) return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  if (draft.change_id) {
    return NextResponse.json({ error: "This draft is already queued" }, { status: 409 });
  }

  const open = (await listChanges(site.id)).filter(
    (c) => c.status === "pending" || c.status === "approved",
  );
  if (open.length >= MAX_OPEN_CHANGES) {
    return NextResponse.json(
      { error: `There are already ${open.length} open changes — publish or clear those first (blast-radius cap).` },
      { status: 409 },
    );
  }

  const settings = await getSettings(site.id);
  const autoMode = !settings.master_lock && !settings.auto_paused;

  const svc = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  const { data: change, error } = await svc
    .from("sentinel_changes")
    .insert({
      site_id: site.id,
      kind: "content",
      status: autoMode ? "approved" : "pending",
      target: null,
      before: { title: draft.title }, // enough for the plugin to find & trash the WP draft on revert
      after: {
        title: draft.title,
        body: draft.body,
        metaDescription: draft.meta_description,
      },
      diff: {
        label: `New article draft targeting “${draft.target_keyword}” — lands in WordPress as a draft, not published.`,
        removed: "(no article)",
        added: `${draft.title}\n\n${draft.body.slice(0, 400)}…`,
      },
      source: autoMode ? "auto" : "manual",
      ...(autoMode ? { approved_at: new Date().toISOString() } : {}),
    })
    .select("id")
    .single();
  if (error) {
    console.error("[console:queue-draft]", error);
    return NextResponse.json({ error: "Failed to queue draft" }, { status: 502 });
  }

  await updateDraft(site.id, draft.id, { change_id: change.id as string, status: "queued" });

  if (autoMode && (await recentChangeCount(site.id)) > 3) {
    await updateSettings(site.id, { auto_paused: true });
  }

  if (autoMode) await applyApprovedWebly(site);

  return NextResponse.json({ ok: true, changeId: change.id, auto: autoMode });
}
