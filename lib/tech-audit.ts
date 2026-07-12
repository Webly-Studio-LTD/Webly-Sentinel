// Composite technical audit — the deterministic "Health Score" panel (Page
// Speed / SEO / LLM-optimization), file checks (sitemap.xml, robots.txt,
// llms.txt) and a concrete issues list. No LLM calls: everything here is
// machine-checkable so it's free to run and safe to re-run on a schedule.

import * as cheerio from "cheerio";
import { normalizeDomain } from "./scrape";
import { fetchAudit, runChecks } from "./audit";
import { latestPerformance, latestTechAudit, saveTechAudit, type SiteRow, type TechAuditRow } from "./console-db";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

export interface AuditIssue {
  key: string;
  title: string;
  detail: string;
  category: "seo" | "llm" | "files";
}

async function urlExists(url: string): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": UA },
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** LLM-citation-readiness signals, read from the homepage HTML. */
interface LlmSignals {
  hasStructuredData: boolean; // JSON-LD
  hasH1: boolean;
  hasSubheadings: boolean; // ≥2 H2s
  hasMeta: boolean;
  enoughContent: boolean; // ≥300 words
}

async function fetchLlmSignals(domain: string): Promise<LlmSignals | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`https://${domain}`, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": UA, Accept: "text/html" },
    });
    if (!res.ok) return null;
    const $ = cheerio.load(await res.text());
    const words = $("body").text().replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
    return {
      hasStructuredData: $('script[type="application/ld+json"]').length > 0,
      hasH1: $("h1").length >= 1,
      hasSubheadings: $("h2").length >= 2,
      hasMeta: ($('meta[name="description"]').attr("content") ?? "").trim().length > 0,
      enoughContent: words >= 300,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const pct = (passed: number, total: number) => (total ? Math.round((passed / total) * 100) : 0);

/**
 * Run the composite audit for a site, persist a snapshot, return it.
 * Page Speed is read from the latest stored PageSpeed run (run Performance to
 * refresh it); SEO and LLM scores are computed fresh here.
 */
export async function runTechAudit(site: SiteRow): Promise<TechAuditRow> {
  const domain = normalizeDomain(site.url).replace(/^www\./, "");
  const base = `https://${domain}`;

  // ── File checks ──────────────────────────────────────────────────────
  const [sitemap, robots, llms] = await Promise.all([
    urlExists(`${base}/sitemap.xml`),
    urlExists(`${base}/robots.txt`),
    urlExists(`${base}/llms.txt`),
  ]);
  const files = { sitemap, robots, llms };

  const issues: AuditIssue[] = [];

  // ── SEO score (reuse the on-page checks that drive the task feed) ─────
  const signals = await fetchAudit(domain);
  let seoScore = 0;
  if (signals) {
    const checks = runChecks(signals);
    seoScore = pct(checks.filter((c) => c.passed).length, checks.length);
    for (const c of checks) {
      if (!c.passed) issues.push({ key: c.kind, title: c.title, detail: c.detail, category: "seo" });
    }
  }

  // ── LLM-optimization score ───────────────────────────────────────────
  const llmSig = await fetchLlmSignals(domain);
  let llmScore = 0;
  if (llmSig) {
    const llmChecks: { pass: boolean; issue: AuditIssue }[] = [
      {
        pass: llms,
        issue: {
          key: "llms_txt",
          title: "Add an llms.txt file",
          detail: "llms.txt tells AI crawlers (ChatGPT, Perplexity) what your site is about and which pages to cite.",
          category: "files",
        },
      },
      {
        pass: llmSig.hasStructuredData,
        issue: {
          key: "structured_data",
          title: "Add structured data (JSON-LD)",
          detail: "Schema.org JSON-LD helps AI and Google understand your business and quote it accurately.",
          category: "llm",
        },
      },
      {
        pass: llmSig.hasSubheadings,
        issue: {
          key: "subheadings",
          title: "Break content into clear H2 sections",
          detail: "AI assistants cite well-structured pages with descriptive subheadings far more often.",
          category: "llm",
        },
      },
      {
        pass: llmSig.enoughContent,
        issue: {
          key: "thin_content",
          title: "Add more substantive content to the homepage",
          detail: "Pages under ~300 words rarely get cited by AI answer engines — there's too little to quote.",
          category: "llm",
        },
      },
      {
        pass: llmSig.hasH1 && llmSig.hasMeta,
        issue: {
          key: "llm_basics",
          title: "Ensure a clear H1 and meta description",
          detail: "A single descriptive H1 and a meta summary give AI a clean, quotable statement of what you do.",
          category: "llm",
        },
      },
    ];
    llmScore = pct(llmChecks.filter((c) => c.pass).length, llmChecks.length);
    for (const c of llmChecks) if (!c.pass) issues.push(c.issue);
  }

  // File-presence issues for sitemap/robots (llms.txt handled in LLM block)
  if (!sitemap)
    issues.push({
      key: "sitemap",
      title: "Add a sitemap.xml",
      detail: "A sitemap helps Google and AI crawlers discover every page on your site.",
      category: "files",
    });
  if (!robots)
    issues.push({
      key: "robots",
      title: "Add a robots.txt",
      detail: "robots.txt tells crawlers what they can access — and can point them at your sitemap.",
      category: "files",
    });

  // ── Page Speed (from the latest stored PageSpeed run) ────────────────
  const perf = await latestPerformance(site.id, "mobile");
  const pagespeedScore = perf?.performance ?? null;

  // ── Health rollup ────────────────────────────────────────────────────
  const parts = [seoScore, llmScore, ...(pagespeedScore != null ? [pagespeedScore] : [])];
  const healthScore = parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : 0;

  await saveTechAudit(site.id, { healthScore, seoScore, llmScore, pagespeedScore, files, issues });
  const saved = await latestTechAudit(site.id);
  if (!saved) throw new Error("Saved tech-audit snapshot could not be read back");
  return saved;
}
