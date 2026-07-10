// Same-domain BFS crawl for internal-link analysis. Deliberately small:
// ≤25 pages, 8s per page, text truncated — enough signal for link proposals
// without hammering anyone's site.

import * as cheerio from "cheerio";
import { normalizeDomain } from "./scrape";

export interface CrawledPage {
  path: string; // "/about/"
  title: string;
  text: string; // visible text, truncated
  outLinks: string[]; // internal paths this page links to
}

export interface CrawlResult {
  pages: CrawledPage[];
  inboundCounts: Record<string, number>;
  orphans: string[]; // paths with ≤1 inbound link (home excluded)
}

const MAX_PAGES = 25;
const PAGE_TIMEOUT_MS = 8_000;
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function normalizePath(href: string, domain: string): string | null {
  try {
    const url = new URL(href, `https://${domain}/`);
    if (normalizeDomain(url.hostname) !== domain) return null; // external
    if (/\.(png|jpe?g|gif|svg|webp|pdf|zip|css|js|ico|xml|mp4|webm)$/i.test(url.pathname))
      return null;
    let path = url.pathname;
    if (!path.endsWith("/")) path += "/";
    return path;
  } catch {
    return null;
  }
}

async function fetchPage(domain: string, path: string): Promise<{ html: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PAGE_TIMEOUT_MS);
  try {
    const res = await fetch(`https://${domain}${path}`, {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": UA, Accept: "text/html" },
    });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return null;
    return { html: await res.text() };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function crawlSite(domainInput: string): Promise<CrawlResult> {
  const domain = normalizeDomain(domainInput);
  const queue: string[] = ["/"];
  const seen = new Set<string>(["/"]);
  const pages: CrawledPage[] = [];

  while (queue.length && pages.length < MAX_PAGES) {
    const path = queue.shift()!;
    const fetched = await fetchPage(domain, path);
    if (!fetched) continue;

    const $ = cheerio.load(fetched.html);
    $("script, style, noscript, svg, nav, footer, header").remove();

    const outLinks = new Set<string>();
    $("a[href]").each((_, el) => {
      const p = normalizePath($(el).attr("href") ?? "", domain);
      if (p && p !== path) outLinks.add(p);
    });

    const outLinkList = Array.from(outLinks);
    pages.push({
      path,
      title: $("title").first().text().trim() || $("h1").first().text().trim(),
      text: $("body").text().replace(/\s+/g, " ").trim().slice(0, 1500),
      outLinks: outLinkList,
    });

    for (const p of outLinkList) {
      if (!seen.has(p) && seen.size < MAX_PAGES * 2) {
        seen.add(p);
        queue.push(p);
      }
    }
  }

  const inboundCounts: Record<string, number> = {};
  for (const page of pages) inboundCounts[page.path] = 0;
  for (const page of pages) {
    for (const link of page.outLinks) {
      if (link in inboundCounts) inboundCounts[link]++;
    }
  }

  const orphans = pages
    .filter((p) => p.path !== "/" && (inboundCounts[p.path] ?? 0) <= 1)
    .map((p) => p.path);

  return { pages, inboundCounts, orphans };
}
