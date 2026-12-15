import { NextResponse } from "next/server";
import {
  getBrand,
  getSettings,
  getSiteFor,
  insertChanges,
  listChanges,
  recentChangeCount,
  updateSettings,
} from "@/lib/console-db";
import { generateJson } from "@/lib/llm";
import { fetchSite } from "@/lib/scrape";
import { applyApprovedWebly } from "@/lib/apply";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_OPEN_CHANGES = 10; // blast-radius cap per site

const SYSTEM = `You are a precise on-page SEO editor. You rewrite titles and meta descriptions to be specific, honest and compelling — no clickbait, no keyword stuffing. You respect the site's brand voice. Output STRICT JSON only, no prose, no markdown fences.`;

interface ProposedFix {
  kind: "title" | "meta";
  reason: string;
  after: string;
}

/** Scrape the homepage, have Claude propose title/meta rewrites, queue as pending changes. */
export async function POST(_req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  const open = (await listChanges(site.id)).filter(
    (c) => c.status === "pending" || c.status === "approved",
  );
  if (open.length >= MAX_OPEN_CHANGES) {
    return NextResponse.json(
      { error: `There are already ${open.length} open changes — publish or clear those first (blast-radius cap).` },
      { status: 409 },
    );
  }

  const signals = await fetchSite(site.url);
  if (!signals) {
    return NextResponse.json(
      { error: "Couldn't fetch the site to inspect its current tags" },
      { status: 502 },
    );
  }

  const brand = await getBrand(site.id);

  const userPrompt = `Site: ${site.url}
Brand summary: ${brand?.summary ?? "(none)"}
Positioning: ${brand?.positioning ?? "(none)"}
Tone: ${brand?.tone ?? "clear and plain-spoken"}
Focus keywords: ${(brand?.focus_keywords ?? []).join(", ") || "(none)"}

CURRENT homepage title: ${signals.title || "(missing)"}
CURRENT meta description: ${signals.metaDescription || "(missing)"}
H1/H2 headings: ${signals.headings.slice(0, 8).join(" | ") || "(none)"}

Propose improvements. Rules:
- Only propose a change if it's a genuine improvement; skip what's already good.
- Title: 45-60 chars, include the most valuable focus keyword naturally.
- Meta description: 140-155 chars, specific value proposition, matches brand tone.

Return ONLY a JSON array (possibly empty), each item:
{ "kind": "title" | "meta", "reason": string, "after": string }`;

  try {
    const fixes = await generateJson<ProposedFix[]>(SYSTEM, userPrompt);
    const valid = (Array.isArray(fixes) ? fixes : [])
      .filter(
        (f) =>
          (f.kind === "title" || f.kind === "meta") &&
          typeof f.after === "string" &&
          f.after.trim(),
      )
      .slice(0, MAX_OPEN_CHANGES - open.length);

    if (!valid.length) {
      return NextResponse.json({ created: 0, note: "No improvements proposed — tags look fine." });
    }

    // Auto mode: master lock OFF and not paused → changes go straight to approved
    const settings = await getSettings(site.id);
    const autoMode = !settings.master_lock && !settings.auto_paused;

    const created = await insertChanges(
      site.id,
      valid.map((f) => {
        const before = f.kind === "title" ? signals.title : signals.metaDescription;
        return {
          kind: f.kind,
          target: "/",
          before: { value: before || "" },
          after: { value: f.after.trim() },
          diff: {
            label: f.reason,
            removed: before || "(missing)",
            added: f.after.trim(),
          },
          source: autoMode ? ("auto" as const) : ("manual" as const),
          status: autoMode ? ("approved" as const) : ("pending" as const),
        };
      }),
    );

    // Kill switch: too many auto changes inside an hour pauses auto mode
    if (autoMode && (await recentChangeCount(site.id)) > 3) {
      await updateSettings(site.id, { auto_paused: true });
    }

    // Webly-git sites in auto mode apply the approved changes immediately
    if (autoMode) await applyApprovedWebly(site);

    return NextResponse.json({ created, auto: autoMode });
  } catch (err) {
    console.error("[console:propose-fixes]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Proposal failed" },
      { status: 502 },
    );
  }
}
