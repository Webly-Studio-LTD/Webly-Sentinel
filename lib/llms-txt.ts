// Generate an llms.txt (llmstxt.org spec) for a site: a markdown file at the
// root that tells AI crawlers what the site is and which pages to cite. Built
// deterministically from the site crawl + brand, so it's free to run and works
// on prod without API credits. Published via the Webly git channel as an
// `llms_txt` change, so it flows through the normal approve/apply/revert spine.

import { crawlSite } from "./crawl";
import { getBrand, type SiteRow } from "./console-db";
import { normalizeDomain } from "./scrape";

function firstSentence(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t) return "";
  const end = t.search(/[.!?]\s/);
  const s = end > 0 ? t.slice(0, end + 1) : t;
  return s.length > max ? `${s.slice(0, max - 1).trim()}…` : s;
}

function titleCaseDomain(domain: string): string {
  const name = domain.replace(/^www\./, "").split(".")[0];
  return name
    .split(/[-_]/)
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : p))
    .join("-");
}

/** Build the llms.txt body. Returns the file content as a string. */
export async function generateLlmsTxt(site: SiteRow): Promise<string> {
  const domain = normalizeDomain(site.url).replace(/^www\./, "");
  const base = `https://${domain}`;
  const brand = await getBrand(site.id);

  const title = titleCaseDomain(domain);
  const summary =
    (brand?.positioning && firstSentence(brand.positioning)) ||
    (brand?.summary && firstSentence(brand.summary)) ||
    `${title} — see ${base} for details.`;

  const lines: string[] = [`# ${title}`, "", `> ${summary}`, ""];

  if (brand?.summary && brand.summary.trim() && brand.summary !== summary) {
    lines.push(brand.summary.trim(), "");
  }

  // Crawl for the real page list. Degrade gracefully to just the homepage.
  let pages: { path: string; title: string; text: string }[] = [];
  try {
    const crawl = await crawlSite(site.url);
    // Drop index aliases that duplicate "/" (e.g. /index/, /index.html/).
    pages = crawl.pages.filter((p) => !/^\/index(\.html?)?\/$/i.test(p.path));
  } catch {
    pages = [];
  }
  if (!pages.length) pages = [{ path: "/", title, text: "" }];

  lines.push("## Pages", "");
  for (const p of pages) {
    const url = `${base}${p.path}`;
    const label = p.title?.trim() || p.path;
    const desc = firstSentence(p.text, 120);
    lines.push(desc ? `- [${label}](${url}): ${desc}` : `- [${label}](${url})`);
  }
  lines.push("");

  return lines.join("\n");
}
