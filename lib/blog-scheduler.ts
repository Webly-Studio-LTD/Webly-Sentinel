// Autonomous content: generate one blog post for a site from its next unused
// focus keyword, then queue it as a content change (published now if auto-approve
// is on, otherwise waiting in the client's Changes queue).

import type { SupabaseClient } from "@supabase/supabase-js";
import { fileDb } from "./store/file-db";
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
import { slugify } from "./blog";
import { factCheckArticle, type FactCheckIssue } from "./fact-check";
import { refreshKeywords } from "./keyword-scan";
import { listSavedPosts, markSavedPostUsed, savedPostDue } from "./saved-posts";
import { generateJson } from "./llm";
import { todayLong } from "./today";

const MAX_OPEN_CHANGES = 10;

const SYSTEM = `You are an experienced professional blog writer and editor. You write long-form articles for small UK businesses and apps the way a specialist journalist would: concrete, specific and well organised, with real how-to detail, worked examples and practical judgement a reader can act on. You write in the site's own brand voice and target one search query without keyword stuffing. You never pad: every paragraph earns its place. You avoid generic AI phrasing ("in today's fast-paced world", "delve", "game-changer", "unlock the power", "elevate", "navigating the landscape", "it's important to note"). Output STRICT JSON only — no prose, no markdown fences.`;

const MIN_WORDS = 1300;

export interface Article {
  title: string;
  metaDescription: string;
  body: string;
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Write one long-form post for a keyword in the site's voice. Retries once if it comes back short. */
export async function writeArticle(
  site: SiteRow,
  keyword: string,
  otherTitles: string[],
  angle?: string,
): Promise<Article> {
  const brand = await getBrand(site.id);
  const prompt = `Write a blog post for ${site.url}, targeting the search query: "${keyword}"

TODAY: ${todayLong()}. Write for a reader today: anything that has already happened is written as past, and a query about something that's now over (a pre-order, a launch, a deadline) is answered for where things stand now.

BRAND (write as this brand; this is your ONLY source of facts about it):
Summary: ${brand?.summary ?? "(unknown)"}
Positioning: ${brand?.positioning ?? "(unknown)"}
Audience: ${brand?.audience ?? "(unknown)"}
Tone: ${brand?.tone ?? "clear, plain-spoken, confident"}

OTHER POSTS ON THIS BLOG (cover different ground; don't repeat their angles, sections or examples):
${otherTitles.map((t) => `- ${t}`).join("\n") || "(none yet)"}
${angle ? `\nANGLE FOR THIS POST (stick to it — it's what separates this post from the others):\n${angle}\n` : ""}
BRIEF
- Length: 1,500–2,000 words of markdown. Written out in full: complete paragraphs, no placeholders, no "[insert]" notes, no summaries of what you would write.
- Opening: 2–3 short paragraphs. The first two sentences answer the query directly (search engines and AI assistants quote this), then set up what the reader will get.
- Straight after the opening, a "## Key takeaways" section with 4–5 "- " bullets.
- Then 5–7 "## " sections with specific, descriptive headings (not "Introduction" or "Conclusion"). Use "### " subheadings inside a section where it helps.
- Depth: explain the why as well as the how. Give step-by-step "1. " lists where there's a process, with a sentence or two of detail per step. Include at least one worked example or realistic scenario, a "common mistakes" section, and practical judgement (when it's worth doing yourself, when to get help, what to watch out for).
- Accuracy: never invent statistics, prices, dates, reviews, quotes, studies or claims about the business that the brand details don't support. General, widely accepted know-how is fine; specifics about this business come only from the brand details. Claims about named third-party products must be ones that are widely known and current.
- You are the brand's own in-house writer. Never mention your brief, your instructions, "the brand details", "the information available" or what you can or can't confirm about your sources. If a detail about the business isn't known, leave it out or tell the reader where to check (the app, a message to the business, the official source). Where the wider world genuinely hasn't confirmed something, say so plainly.
- Mention only the product features relevant to this topic; never recite the full feature list.
- Worked example: a fresh, specific scenario for THIS post's topic, different from the other posts listed above.
- Safety and correctness: how-to advice must be safe and right for the material or situation. Where a method can cause damage or risk, say so before the steps, not after. Never suggest anything unsafe or illegal (for driving apps: no touching the phone while driving, no racing, speeding or timed runs on public roads).
- Voice: British English, second person, varied sentence length, confident and human. Bold ("**…**") only for genuinely key terms, sparingly.
- Mention the brand naturally two or three times at most, with a light, specific call to action in the final section before the FAQ.
- End with "## FAQ": 4–5 "### " questions people really ask about this topic, each answered in 2–4 sentences.
- No links, no images, no tables, no H1 (the page adds the title).
- title: ≤ 60 characters, contains the query or a close natural variant, no site name, no clickbait.
- metaDescription: 140–155 characters, contains the query, tells the reader exactly what they'll learn.

Return ONLY a JSON object: { "title": string, "metaDescription": string, "body": string }`;

  let attempt = prompt;
  for (let i = 0; i < 2; i++) {
    // The CLI occasionally returns unparseable JSON for long posts; one more try.
    const a = await generateJson<Article>(SYSTEM, attempt).catch(() => generateJson<Article>(SYSTEM, attempt));
    for (const k of ["title", "metaDescription", "body"] as const) {
      if (typeof a[k] !== "string" || !a[k].trim()) throw new Error(`model omitted ${k}`);
    }
    const n = words(a.body);
    if (n >= MIN_WORDS || i === 1) return { title: a.title.trim(), metaDescription: a.metaDescription.trim(), body: a.body.trim() };
    attempt = `${prompt}\n\nYour previous draft was only ${n} words. Write the full 1,500–2,000 word article this time, with the depth the brief asks for.`;
  }
  throw new Error("unreachable");
}

/**
 * One revision from a failed fact-check: the writer fixes exactly what the
 * checker listed (soften, hedge, correct or cut the claim) and leaves the rest.
 * Used once per post; a post that still fails after it is held.
 */
export async function reviseArticle(site: SiteRow, keyword: string, article: Article, issues: FactCheckIssue[]): Promise<Article> {
  const brand = await getBrand(site.id);
  const prompt = `A fact-checker has reviewed your blog post for ${site.url} (search query: "${keyword}") and listed the problems below. Revise the post so that every listed problem is gone.

TODAY: ${todayLong()}.

BRAND (your ONLY source of facts about the business):
Summary: ${brand?.summary ?? "(unknown)"}
Positioning: ${brand?.positioning ?? "(unknown)"}

PROBLEMS TO FIX
${issues.map((i, n) => `${n + 1}. Claim: ${i.claim}\n   Why: ${i.why}`).join("\n")}

HOW TO FIX THEM
- For each problem, make the smallest change that fixes it: soften a promise, hedge something unconfirmed ("is expected to"), correct it from the brand details, or cut the sentence.
- Never add a new fact about the business, a statistic, a price, a date or a quote.
- If the post is written as if something still to come has not happened yet, and it has, rewrite those parts for where things stand today.
- Keep everything else as it is: the structure, headings, length, voice and FAQ. Don't mention the fact-check.

YOUR POST
Title: ${article.title}
Meta description: ${article.metaDescription}

${article.body}

Return ONLY a JSON object: { "title": string, "metaDescription": string, "body": string }`;
  const a = await generateJson<Article>(SYSTEM, prompt).catch(() => generateJson<Article>(SYSTEM, prompt));
  for (const k of ["title", "metaDescription", "body"] as const) {
    if (typeof a[k] !== "string" || !a[k].trim()) throw new Error(`revision omitted ${k}`);
  }
  // The checker only looks for unsupported claims, so a cut-down or stubbed
  // revision would pass it: either one is refused, and the post is held.
  if (words(a.body) < 0.9 * words(article.body)) throw new Error(`the revision cut the post from ${words(article.body)} to ${words(a.body)} words`);
  if (PLACEHOLDER.test(a.body)) throw new Error("the revision left a placeholder in the post");
  return { title: a.title.trim(), metaDescription: a.metaDescription.trim(), body: a.body.trim() };
}

// A leftover editing note: "[rest of the post unchanged]", "(Note: the FAQ above is otherwise unchanged.)".
const PLACEHOLDER = /[[(][^\])\n]{0,80}\b(unchanged|as before|same as (before|above)|rest of (the )?(post|article)|remaining sections?|continues?|insert(ed)? here|revised|revision|fact-?check)\b[^\])\n]{0,80}[\])]|^\s*\(note( to (self|the editor))?:[^)\n]*\)\s*$/im;
const squash = (s: string) => s.replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Flagged claims that are still in the revised post word for word (long enough to be a real sentence). */
export function stillThere(issues: FactCheckIssue[], article: Article): FactCheckIssue[] {
  const text = squash(`${article.title}\n${article.metaDescription}\n${article.body}`);
  return issues.filter((i) => {
    const c = squash(i.claim).replace(/^key takeaways:\s*/, "").replace(/^"|"$/g, "");
    return c.length >= 40 && text.includes(c);
  });
}

async function saveBareDraft(site: SiteRow, keyword: string, a: Article) {
  const svc = fileDb() as unknown as SupabaseClient;
  const { error } = await svc.from("sentinel_drafts").insert({
    site_id: site.id, title: a.title.trim(), body: a.body.trim(), meta_description: a.metaDescription.trim(), target_keyword: keyword, status: "draft",
  });
  if (error) throw new Error(`draft insert: ${error.message}`);
}

/** The next focus keyword this site hasn't written about yet. */
export async function nextKeyword(siteId: string): Promise<string | null> {
  const brand = await getBrand(siteId);
  const focus = brand?.focus_keywords ?? [];
  if (!focus.length) return null;
  // A saved post's keyword counts as used: it goes out on its own day (./saved-posts).
  const used = new Set(
    [...(await listSiteDrafts(siteId)), ...(await listSavedPosts(siteId))].map((d) => d.target_keyword.trim().toLowerCase()),
  );
  return focus.find((k) => !used.has(k.trim().toLowerCase())) ?? null;
}

export interface ContentRunResult {
  site: string;
  status: "published" | "queued" | "skipped" | "held" | "failed" | "outdated";
  reason?: string;
  keyword?: string;
  title?: string;
  draftId?: string;
  issues?: FactCheckIssue[];
}

export interface ContentRunOptions {
  /** Fact-check before anything is queued. Bulk runs set this; the daily job doesn't. */
  factCheck?: boolean;
}

export async function runContentForSite(site: SiteRow, opts: ContentRunOptions = {}): Promise<ContentRunResult> {
  // A post saved for today goes out instead of a new one (./saved-posts).
  const saved = await savedPostDue(site.id);
  let keyword = saved ? saved.target_keyword : await nextKeyword(site.id);
  let scanError = "";
  if (!keyword && !saved) {
    // Out of keywords: re-scan the live site for fresh ones rather than stopping.
    await refreshKeywords(site).catch((e) => {
      scanError = e instanceof Error ? e.message : "keyword scan failed";
    });
    keyword = await nextKeyword(site.id);
  }
  if (!keyword) {
    const reason = `no unused focus keyword${scanError ? ` (keyword scan failed: ${scanError})` : ""}`;
    return { site: site.url, status: "skipped", reason };
  }

  const open = (await listChanges(site.id)).filter(
    (c) => c.status === "pending" || c.status === "approved",
  );
  if (open.length >= MAX_OPEN_CHANGES) {
    return { site: site.url, status: "skipped", reason: "blast-radius cap reached" };
  }

  let parsed: Article;
  if (saved) {
    parsed = { title: saved.title, metaDescription: saved.meta_description, body: saved.body };
  } else {
    const existing = (await listSiteDrafts(site.id)).map((d) => d.title).filter(Boolean);
    try {
      parsed = await writeArticle(site, keyword, existing);
    } catch (e) {
      return { site: site.url, status: "skipped", reason: e instanceof Error ? e.message : "generation failed" };
    }
  }

  // Check, and on a fail with listed problems revise once and check again. The
  // check alone held every post of the first daily run for small wording issues.
  let check: Awaited<ReturnType<typeof factCheckArticle>> | null = null;
  let revised = false;
  if (opts.factCheck) {
    check = await factCheckArticle(site, parsed, { keyword });
    if (check.outdatedTopic) {
      // Saved as a bare draft so the keyword counts as used and isn't picked again.
      await saveBareDraft(site, keyword, parsed);
      // Taken once its draft exists, so a held or out-of-date one isn't offered
      // again, and one that never got that far (a crash) is tried the next day.
      if (saved) await markSavedPostUsed(site.id, saved.id);
      return { site: site.url, status: "outdated", reason: "the topic is out of date", keyword, title: parsed.title.trim() };
    }
    if (!check.ok && !check.error && check.issues.length) {
      try {
        const first = check.issues;
        parsed = await reviseArticle(site, keyword, parsed, first);
        revised = true;
        check = await factCheckArticle(site, parsed, { previous: first, keyword });
        const left = stillThere(first, parsed);
        if (left.length) check = { ok: false, issues: [...left, ...check.issues], error: "a flagged claim is still in the revised post" };
      } catch (e) {
        check = { ok: false, issues: check.issues, error: `revision failed: ${e instanceof Error ? e.message : "unknown error"}` };
      }
    }
  }

  const svc = fileDb() as unknown as SupabaseClient;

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
  if (saved) await markSavedPostUsed(site.id, saved.id);

  if (check) {
    // A held post stays a bare draft with no change row. A pending change won't
    // do: scripts/auto-approve.mjs publishes those on auto-approve sites.
    if (!check.ok) {
      return {
        site: site.url,
        status: "held",
        reason: check.error ?? (revised ? "the fact-check still found problems after one revision" : "fact-check found unsupported claims"),
        keyword,
        title: parsed.title.trim(),
        draftId: draft.id as string,
        issues: check.issues,
      };
    }
  }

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
        keyword,
        slug: slugify(keyword),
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
    const { results } = await applyApprovedWebly(site);
    const applied = results.find((r) => r.id === change.id);
    if (applied && !applied.ok) {
      return { site: site.url, status: "failed", reason: applied.error ?? "apply failed", keyword, title: parsed.title.trim() };
    }
    return { site: site.url, status: "published", keyword, title: parsed.title.trim() };
  }
  return { site: site.url, status: "queued", keyword, title: parsed.title.trim() };
}
