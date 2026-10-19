// Live keyword scan: crawl the site as it is now, look at what the blog already
// covers, and ask for fresh long-tail keywords to write about next. New ones are
// appended to the site's focus_keywords, which the content scheduler works
// through one post at a time. Called on demand and whenever a site runs dry.

import { crawlSite } from "./crawl";
import { getBrand, listSiteDrafts, upsertBrand, type SiteRow } from "./console-db";
import { generateJson } from "./llm";

const SYSTEM = `You are an SEO strategist for small UK businesses and apps. You pick realistic long-tail search queries a new, low-authority site can actually rank for. Output STRICT JSON only — no prose, no markdown fences.`;

function tokens(s: string): Set<string> {
  const stop = new Set(["the", "a", "an", "and", "or", "to", "for", "of", "in", "on", "how", "what", "is", "your", "with", "uk", "do", "you", "it", "my", "can", "best"]);
  return new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]+/g, " ")
      .split(/\s+/)
      .filter((w) => w && !stop.has(w))
      .map((w) => w.replace(/s$/, "")),
  );
}

/** Near-duplicate check so two posts don't compete for the same query. `common`
 * holds words shared by most of the site's keywords (e.g. "gta 6"), ignored here. */
export function overlaps(a: string, b: string, common: Set<string> = new Set()): boolean {
  const strip = (t: Set<string>) => new Set(Array.from(t).filter((w) => !common.has(w) && !/^\d+$/.test(w)));
  const x = strip(tokens(a));
  const y = strip(tokens(b));
  if (!x.size || !y.size) return false;
  let shared = 0;
  x.forEach((t) => {
    if (y.has(t)) shared++;
  });
  return shared / Math.min(x.size, y.size) >= 0.75;
}

export interface KeywordScanResult {
  site: string;
  pagesCrawled: number;
  added: string[];
  rejected: string[];
}

export async function refreshKeywords(site: SiteRow, count = 10): Promise<KeywordScanResult> {
  const crawl = await crawlSite(site.url);
  const brand = await getBrand(site.id);
  const drafts = await listSiteDrafts(site.id);
  const covered = [
    ...drafts.map((d) => d.title),
    ...drafts.map((d) => d.target_keyword),
    ...(brand?.focus_keywords ?? []),
  ].filter(Boolean);

  const pages = crawl.pages
    .slice(0, 15)
    .map((p) => `- ${p.path} — ${p.title}\n  ${p.text.replace(/\s+/g, " ").slice(0, 500)}`)
    .join("\n");

  const prompt = `Site: ${site.url}

BRAND
Summary: ${brand?.summary ?? "(unknown)"}
Positioning: ${brand?.positioning ?? "(unknown)"}
Audience: ${brand?.audience ?? "(unknown)"}

THE LIVE SITE RIGHT NOW (crawled today, ${crawl.pages.length} pages)
${pages || "(crawl returned nothing — infer from the brand)"}

ALREADY COVERED — do NOT propose these or close variants of them:
${covered.map((c) => `- ${c}`).join("\n") || "(nothing yet)"}

Propose ${count} new blog-post target keywords for this site.
Rules:
- Real queries a UK customer types into Google (or asks an AI assistant), 3–8 words, lower case.
- Mix question queries ("how to…", "what is…", "how much does…") with commercial ones, and local ones where the business is local.
- Each must be winnable by a small, new site: specific long-tail, not head terms.
- Each must match what this business genuinely offers or knows, so the post can link to a real page on the site.
- No two keywords may target the same intent as each other or as anything already covered.

Return ONLY: { "keywords": [ { "keyword": string, "intent": "informational" | "commercial" | "local", "angle": string } ] }`;

  const parsed = await generateJson<{ keywords: { keyword: string }[] }>(SYSTEM, prompt);
  const candidates = (parsed.keywords ?? []).map((k) => (k?.keyword ?? "").trim().toLowerCase()).filter(Boolean);
  const all = [...covered, ...candidates];
  const freq = new Map<string, number>();
  all.forEach((s) => tokens(s).forEach((t) => freq.set(t, (freq.get(t) ?? 0) + 1)));
  const common = new Set(Array.from(freq).filter(([, n]) => n > all.length / 2).map(([t]) => t));
  const added: string[] = [];
  const rejected: string[] = [];
  for (const kw of candidates) {
    if ([...covered, ...added].some((c) => overlaps(kw, c, common))) rejected.push(kw);
    else added.push(kw);
  }
  if (added.length) {
    await upsertBrand(site.id, { focus_keywords: [...(brand?.focus_keywords ?? []), ...added] });
  }
  return { site: site.url, pagesCrawled: crawl.pages.length, added, rejected };
}
