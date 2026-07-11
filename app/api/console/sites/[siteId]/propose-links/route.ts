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
import { currentUser } from "@/lib/supabase/server";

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
export async function POST(_req: Request, { params }: { params: { siteId: string } }) {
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
    const valid = (Array.isArray(proposals) ? proposals : [])
      .filter((p) => {
        if (
          typeof p.original !== "string" ||
          typeof p.with_link !== "string" ||
          !p.original.trim() ||
          !p.with_link.includes("<a ")
        )
          return false;
        // The sentence MUST actually exist on the target page, or the applier
        // can't safely edit it. Drop mismatches (this is what caused a no-op).
        const page = pageByPath.get(p.targetPath);
        return page != null && page.text.includes(p.original.trim());
      })
      .slice(0, Math.min(MAX_LINK_PROPOSALS, MAX_OPEN_CHANGES - open.length));

    if (!valid.length) {
      return NextResponse.json({ created: 0, note: "No worthwhile link insertions found." });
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
