import { NextResponse } from "next/server";
import {
  getSettings,
  getSiteFor,
  insertChanges,
  listChanges,
  updateSettings,
  recentChangeCount,
} from "@/lib/console-db";
import { generateLlmsTxt } from "@/lib/llms-txt";
import { applyApprovedWebly } from "@/lib/apply";
import { normalizeDomain } from "@/lib/scrape";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_OPEN_CHANGES = 10;

/** Read the site's current llms.txt (empty string if none) so we can revert to it. */
async function currentLlmsTxt(domain: string): Promise<string> {
  try {
    const res = await fetch(`https://${normalizeDomain(domain)}/llms.txt`, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!res.ok) return "";
    return await res.text();
  } catch {
    return "";
  }
}

/** Generate an llms.txt and queue it as a webly_git change (applies if auto). */
export async function POST(_req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  if (site.write_channel !== "webly_git" || !site.git_repo_path) {
    return NextResponse.json(
      { error: "llms.txt publishing needs a Webly-git write channel for this site." },
      { status: 409 },
    );
  }

  const open = (await listChanges(site.id)).filter(
    (c) => c.status === "pending" || c.status === "approved",
  );
  if (open.length >= MAX_OPEN_CHANGES) {
    return NextResponse.json(
      { error: `There are already ${open.length} open changes — publish or clear those first.` },
      { status: 409 },
    );
  }

  try {
    const next = await generateLlmsTxt(site);
    const current = await currentLlmsTxt(site.url);
    if (next.trim() === current.trim()) {
      return NextResponse.json({ created: 0, note: "llms.txt is already up to date." });
    }

    const settings = await getSettings(site.id);
    const autoMode = !settings.master_lock && !settings.auto_paused;

    const created = await insertChanges(site.id, [
      {
        kind: "llms_txt" as const,
        target: "/llms.txt",
        before: { content: current },
        after: { content: next },
        diff: {
          label: current ? "Update llms.txt for AI crawlers" : "Add llms.txt for AI crawlers",
          removed: current || "(no llms.txt yet)",
          added: next,
        },
        source: autoMode ? ("auto" as const) : ("manual" as const),
        status: autoMode ? ("approved" as const) : ("pending" as const),
      },
    ]);

    if (autoMode && (await recentChangeCount(site.id)) > 3) {
      await updateSettings(site.id, { auto_paused: true });
    }
    if (autoMode) await applyApprovedWebly(site);

    return NextResponse.json({ created, auto: autoMode });
  } catch (err) {
    console.error("[console:propose-llms]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "llms.txt generation failed" },
      { status: 502 },
    );
  }
}
