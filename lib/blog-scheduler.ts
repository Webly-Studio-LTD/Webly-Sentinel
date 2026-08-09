// Autonomous content: generate one blog post for a site from its next unused
// focus keyword, then queue it as a content change (published now if auto-approve
// is on, otherwise waiting in the client's Changes queue).

import { createClient } from "@supabase/supabase-js";
import { applyApprovedWebly } from "./apply";
import {
  getBrand,
  getSettings,
  listChanges,
  listSiteDrafts,
  recentChangeCount,
  updateDraft,
  updateSettings,
  type SiteRow,
} from "./console-db";
import { generateJson } from "./llm";

const MAX_OPEN_CHANGES = 10;

const SYSTEM = `You are a senior SEO content writer. You write clear, useful, non-fluffy articles that target a specific long-tail keyword without keyword stuffing, in the site's own brand voice. Output STRICT JSON only — no prose, no markdown fences.`;

/** The next focus keyword this site hasn't written about yet. */
async function nextKeyword(siteId: string): Promise<string | null> {
  const brand = await getBrand(siteId);
  const focus = brand?.focus_keywords ?? [];
  if (!focus.length) return null;
  const used = new Set(
    (await listSiteDrafts(siteId)).map((d) => d.target_keyword.trim().toLowerCase()),
  );
  return focus.find((k) => !used.has(k.trim().toLowerCase())) ?? null;
}

export interface ContentRunResult {
  site: string;
  status: "published" | "queued" | "skipped";
  reason?: string;
  keyword?: string;
  title?: string;
}

export async function runContentForSite(site: SiteRow): Promise<ContentRunResult> {
  const keyword = await nextKeyword(site.id);
  if (!keyword) return { site: site.url, status: "skipped", reason: "no unused focus keyword" };

  const open = (await listChanges(site.id)).filter(
    (c) => c.status === "pending" || c.status === "approved",
  );
  if (open.length >= MAX_OPEN_CHANGES) {
    return { site: site.url, status: "skipped", reason: "blast-radius cap reached" };
  }

  const brand = await getBrand(site.id);
  const userPrompt = `Write an SEO article draft for ${site.url}, targeting the keyword: "${keyword}"

BRAND VOICE (write as this brand):
Summary: ${brand?.summary ?? "(unknown)"}
Positioning: ${brand?.positioning ?? "(unknown)"}
Audience: ${brand?.audience ?? "(unknown)"}
Tone: ${brand?.tone ?? "clear, plain-spoken, confident"}

Rules:
- ~600 words, markdown paragraphs with a couple of ## subheadings.
- Specific and useful; mention the brand naturally at most once.

Return ONLY a JSON object: { "title": string, "metaDescription": string (<=155 chars), "body": string }`;

  const parsed = await generateJson<{ title: string; metaDescription: string; body: string }>(
    SYSTEM,
    userPrompt,
  );
  for (const k of ["title", "metaDescription", "body"] as const) {
    if (typeof parsed[k] !== "string" || !parsed[k].trim()) {
      return { site: site.url, status: "skipped", reason: `model omitted ${k}` };
    }
  }

  const svc = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
    global: { fetch: (i, init) => fetch(i, { ...init, cache: "no-store" }) },
  });

  // Insert draft
  const { data: draft, error: dErr } = await svc
    .from("sentinel_drafts")
    .insert({
      site_id: site.id,
      title: parsed.title.trim(),
      body: parsed.body.trim(),
      meta_description: parsed.metaDescription.trim(),
      target_keyword: keyword,
      status: "draft",
    })
    .select("*")
    .single();
  if (dErr) throw new Error(`draft insert: ${dErr.message}`);

  const settings = await getSettings(site.id);
  const autoMode = !settings.master_lock && !settings.auto_paused;

  // Content change (published-now if auto, else pending for approval)
  const { data: change, error: cErr } = await svc
    .from("sentinel_changes")
    .insert({
      site_id: site.id,
      kind: "content",
      status: autoMode ? "approved" : "pending",
      before: { title: parsed.title.trim() },
      after: {
        title: parsed.title.trim(),
        body: parsed.body.trim(),
        metaDescription: parsed.metaDescription.trim(),
      },
      diff: {
        label: `Scheduled article targeting “${keyword}” — lands as a draft in WordPress, or commits to the site on the Webly channel.`,
        removed: "(no article)",
        added: `${parsed.title.trim()}\n\n${parsed.body.trim().slice(0, 300)}…`,
      },
      source: "auto",
      ...(autoMode ? { approved_at: new Date().toISOString() } : {}),
    })
    .select("id")
    .single();
  if (cErr) throw new Error(`change insert: ${cErr.message}`);

  await updateDraft(site.id, draft.id, { change_id: change.id as string, status: "queued" });

  if (autoMode && (await recentChangeCount(site.id)) > 3) {
    await updateSettings(site.id, { auto_paused: true });
  }

  if (autoMode) {
    await applyApprovedWebly(site);
    return { site: site.url, status: "published", keyword, title: parsed.title.trim() };
  }
  return { site: site.url, status: "queued", keyword, title: parsed.title.trim() };
}
