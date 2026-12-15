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
import { crawlSite } from "@/lib/crawl";
import { generateJson } from "@/lib/llm";
import { applyApprovedWebly } from "@/lib/apply";
import { isSafeLinkEdit } from "@/lib/webly-channel";
import { normalizeDomain } from "@/lib/scrape";
import { currentUser } from "@/lib/supabase/server";

/** Fetch a page's raw HTML source so we can confirm a sentence exists verbatim. */
async function fetchRawHtml(domain: string, path: string): Promise<string | null> {
  try {
    const res = await fetch(`https://${normalizeDomain(domain)}${path}`, {
      signal: AbortSignal.timeout(8000),
      headers: { "User-Agent": "Mozilla/5.0", Accept: "text/html" },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_OPEN_CHANGES = 10;
const MAX_LINK_PROPOSALS = 5;

const SYSTEM = `You are an internal-linking specialist. You propose link insertions that genuinely help readers navigate — never forced, never keyword-stuffed. Each proposal edits ONE existing sentence by wrapping a natural phrase in an <a href="..."> tag; you never invent new sentences. Output STRICT JSON only, no prose, no markdown fences.`;

interface LinkProposal {
  targetPath: string; // the page whose content gets edited
  original: string; // the exact existing sentence
  with_link: string; // the same sentence with one <a href> added
  reason: string;
}

/** Crawl the site, find orphans + anchor opportunities, queue link insertions. */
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

  try {
    const crawl = await crawlSite(site.url);
    if (crawl.pages.length < 2) {
      return NextResponse.json({
        created: 0,
        note: `Only ${crawl.pages.length} crawlable page(s) found — not enough for internal linking.`,
      });
    }

    const brand = await getBrand(site.id);
    const pagesBlock = crawl.pages
      .map(
        (p) =>
          `PATH: ${p.path}\nTITLE: ${p.title}\nINBOUND LINKS: ${crawl.inboundCounts[p.path] ?? 0}\nTEXT: ${p.text.slice(0, 700)}`,
      )
      .join("\n\n---\n\n");

    const userPrompt = `Site: ${site.url}
Focus keywords: ${(brand?.focus_keywords ?? []).join(", ") || "(none)"}
Pages with few inbound links (orphans, prioritise linking TO these): ${crawl.orphans.join(", ") || "(none)"}

CRAWLED PAGES:
${pagesBlock}

Propose up to ${MAX_LINK_PROPOSALS} internal link insertions. Rules:
- "original" MUST be an exact sentence copied verbatim from a page's TEXT above.
- "with_link" is that same sentence with exactly one <a href="/path/">anchor text</a> wrapped around a natural phrase.
- The href must be one of the crawled PATHs. Prefer linking TO orphan pages.
- Skip anything forced. An empty array is a fine answer.

Return ONLY a JSON array, each item:
{ "targetPath": string, "original": string, "with_link": string, "reason": string }`;

    const proposals = await generateJson<LinkProposal[]>(SYSTEM, userPrompt);
    const pageByPath = new Map(crawl.pages.map((p) => [p.path, p]));

    // First-pass filter: shape + safety + exists in rendered text + on a real page
    const candidates = (Array.isArray(proposals) ? proposals : []).filter((p) => {
      if (
        typeof p.original !== "string" ||
        typeof p.with_link !== "string" ||
        !p.original.trim()
      )
        return false;
      const page = pageByPath.get(p.targetPath);
      if (!page || !page.text.includes(p.original.trim())) return false;
      // Reject anything that isn't a single safe same-site anchor insertion
      return isSafeLinkEdit(p.original.trim(), p.with_link.trim());
    });

    // Second pass: confirm the sentence exists verbatim in the page's RAW HTML
    // source (what the applier actually edits), fetching each target once.
    const rawCache = new Map<string, string | null>();
    const valid: LinkProposal[] = [];
    for (const p of candidates) {
      if (valid.length >= Math.min(MAX_LINK_PROPOSALS, MAX_OPEN_CHANGES - open.length)) break;
      if (!rawCache.has(p.targetPath)) {
        rawCache.set(p.targetPath, await fetchRawHtml(site.url, p.targetPath));
      }
      const raw = rawCache.get(p.targetPath);
      // Must appear exactly once in source so replaceOnce can safely target it
      if (raw && raw.indexOf(p.original.trim()) !== -1 && raw.indexOf(p.original.trim()) === raw.lastIndexOf(p.original.trim())) {
        valid.push(p);
      }
    }

    if (!valid.length) {
      return NextResponse.json({ created: 0, note: "No safely-applicable link insertions found." });
    }

    const settings = await getSettings(site.id);
    const autoMode = !settings.master_lock && !settings.auto_paused;

    const created = await insertChanges(
      site.id,
      valid.map((p) => ({
        kind: "link" as const,
        target: p.targetPath,
        // The plugin needs both strings for apply AND revert, so store the
        // pair on both sides; the diff carries the human-readable story.
        before: { original: p.original, with_link: p.with_link },
        after: { original: p.original, with_link: p.with_link },
        diff: { label: p.reason, removed: p.original, added: p.with_link },
        source: autoMode ? ("auto" as const) : ("manual" as const),
        status: autoMode ? ("approved" as const) : ("pending" as const),
      })),
    );

    if (autoMode && (await recentChangeCount(site.id)) > 3) {
      await updateSettings(site.id, { auto_paused: true });
    }

    if (autoMode) await applyApprovedWebly(site);

    return NextResponse.json({ created, auto: autoMode, crawled: crawl.pages.length });
  } catch (err) {
    console.error("[console:propose-links]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Link proposal failed" },
      { status: 502 },
    );
  }
}
