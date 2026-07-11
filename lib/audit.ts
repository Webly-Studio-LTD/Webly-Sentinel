// Deterministic on-page audit — the signal source for auto-detecting task
// completion. Re-scrape the homepage and evaluate concrete, machine-checkable
// SEO conditions (no LLM). Each check knows how to see whether it now passes.

import * as cheerio from "cheerio";
import { normalizeDomain } from "./scrape";

export interface AuditSignals {
  title: string;
  titleLen: number;
  metaDescription: string;
  metaLen: number;
  h1Count: number;
  hasOgImage: boolean;
  hasCanonical: boolean;
}

export async function fetchAudit(domain: string): Promise<AuditSignals | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`https://${normalizeDomain(domain)}`, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html",
      },
    });
    if (!res.ok) return null;
    const $ = cheerio.load(await res.text());
    const title = $("title").first().text().trim();
    const metaDescription = ($('meta[name="description"]').attr("content") ?? "").trim();
    return {
      title,
      titleLen: title.length,
      metaDescription,
      metaLen: metaDescription.length,
      h1Count: $("h1").length,
      hasOgImage: $('meta[property="og:image"]').attr("content") != null,
      hasCanonical: $('link[rel="canonical"]').attr("href") != null,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export type AutoTaskKind =
  | "title_length"
  | "meta_present"
  | "h1_present"
  | "og_image"
  | "canonical";

export interface CheckResult {
  kind: AutoTaskKind;
  title: string; // task title when it FAILS (the thing to do)
  detail: string;
  passed: boolean;
  evidence: Record<string, unknown>;
}

/** Evaluate every auto-checkable condition against a fresh audit. */
export function runChecks(a: AuditSignals): CheckResult[] {
  return [
    {
      kind: "title_length",
      title: "Improve the homepage title tag",
      detail: "The page title should be roughly 30–65 characters and include your main keyword.",
      passed: a.titleLen >= 30 && a.titleLen <= 65,
      evidence: { title: a.title, length: a.titleLen },
    },
    {
      kind: "meta_present",
      title: "Add a homepage meta description",
      detail: "A 50–160 character meta description controls your Google snippet.",
      passed: a.metaLen >= 50 && a.metaLen <= 160,
      evidence: { present: a.metaLen > 0, length: a.metaLen },
    },
    {
      kind: "h1_present",
      title: "Add a single clear H1 heading",
      detail: "Every page should have exactly one H1 that states what the page is about.",
      passed: a.h1Count === 1,
      evidence: { h1Count: a.h1Count },
    },
    {
      kind: "og_image",
      title: "Set a social share image (og:image)",
      detail: "Without og:image, links to your site render without a preview card on social.",
      passed: a.hasOgImage,
      evidence: { hasOgImage: a.hasOgImage },
    },
    {
      kind: "canonical",
      title: "Add a canonical link tag",
      detail: "A canonical tag tells Google which URL is the primary one, avoiding duplicate content.",
      passed: a.hasCanonical,
      evidence: { hasCanonical: a.hasCanonical },
    },
  ];
}
