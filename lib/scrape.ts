import * as cheerio from "cheerio";

export interface SiteSignals {
  title: string;
  metaDescription: string;
  headings: string[];
  bodyExcerpt: string;
  navLabels: string[];
}

/** Strip protocol/path/whitespace down to a bare hostname for display + fetching. */
export function normalizeDomain(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/[\/?#].*$/, "")
    .toLowerCase();
}

/**
 * Fetch the homepage and extract compact brand signals.
 * Returns null on ANY failure (timeout, blocked, non-HTML, parse error) —
 * the analyze route treats null as fetchFailed and lets the model infer
 * from the domain name alone.
 */
export async function fetchSite(domain: string): Promise<SiteSignals | null> {
  const url = `https://${normalizeDomain(domain)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) return null;

    const html = await res.text();
    const $ = cheerio.load(html);

    // Grab nav labels before pruning, then remove non-visible content
    const navLabels = uniq(
      $("nav a, header a")
        .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
        .get()
        .filter((t) => t.length > 0 && t.length <= 40),
    ).slice(0, 20);

    $("script, style, noscript, svg, iframe, template").remove();

    const title =
      $("title").first().text().trim() ||
      $('meta[property="og:title"]').attr("content")?.trim() ||
      "";
    const metaDescription =
      $('meta[name="description"]').attr("content")?.trim() ||
      $('meta[property="og:description"]').attr("content")?.trim() ||
      "";
    const headings = $("h1, h2")
      .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
      .get()
      .filter(Boolean)
      .slice(0, 20);
    const bodyExcerpt = $("body").text().replace(/\s+/g, " ").trim().slice(0, 2000);

    return { title, metaDescription, headings, bodyExcerpt, navLabels };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function uniq(items: string[]): string[] {
  return Array.from(new Set(items));
}
