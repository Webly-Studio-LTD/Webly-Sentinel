// Blog posts on the Webly git channel: renders a content change into the
// site's repo as a fully-tagged post (canonical, Open Graph article, Twitter
// card, BlogPosting + BreadcrumbList JSON-LD) with a branded hero image named
// after the target keyword, then rebuilds the blog index (and, for static
// sites, sitemap.xml) from a manifest of every Sentinel post on the site.
//
// Two site shapes:
//   static  — blog/<slug>.html in the site's own shell, blog/images/, blog/posts.json,
//             blog/index.html, sitemap.xml
//             A static site can keep its own blog page (Web-ly does): if blog/index.html
//             has <!-- sentinel:posts --> ... <!-- /sentinel:posts --> and a card
//             template, <script type="text/html" id="sentinel-card">, only the list
//             between the markers is rebuilt, one card a post from the template, and
//             posts take their shell from that page instead of index.html (see
//             ownBlogPage).
//   Next.js — app/blog/<slug>/page.tsx, public/blog/images/, app/blog/posts.ts
//             (the site's own app/sitemap.ts imports it), app/blog/page.tsx

import { promises as fs } from "fs";
import path from "path";
import * as cheerio from "cheerio";
import type { ChangeRow } from "./console-db";
import { CARD_H, CARD_W, cardBrandFor, renderPostCard } from "./post-image";

// ── Small helpers ─────────────────────────────────────────────────────────

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
/** JSON for an inline <script> — "</" can't close the tag early. */
function scriptJson(v: unknown): string {
  return JSON.stringify(v).replace(/</g, "\\u003c");
}

/** URL slug cut at a word boundary (≤ max chars), never mid-word. */
export function slugify(s: string, max = 60): string {
  const full = s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (full.length <= max) return full || "post";
  const cut = full.slice(0, max + 1);
  const at = cut.lastIndexOf("-");
  return (at > 20 ? cut.slice(0, at) : full.slice(0, max)).replace(/-+$/g, "") || "post";
}

/** The slug posts were written under before word-boundary slugs (kept so their URLs don't move). */
export function legacySlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "post";
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

/** True for a Next.js App Router site — no index.html to scrape; layouts wrap pages. */
export async function isNextAppRouter(repo: string): Promise<boolean> {
  return (await exists(path.join(repo, "app/layout.tsx"))) || (await exists(path.join(repo, "app/layout.jsx")));
}

/** The live origin a site's canonical URLs should use, after its redirects (apex → www etc). */
const originCache = new Map<string, string>();
export async function resolveOrigin(siteUrl: string): Promise<string> {
  const fallback = `https://${siteUrl.replace(/^https?:\/\//, "").replace(/\/.*$/, "")}`;
  const hit = originCache.get(fallback);
  if (hit) return hit;
  try {
    const res = await fetch(fallback + "/", { redirect: "follow", signal: AbortSignal.timeout(10_000) });
    const origin = new URL(res.url).origin;
    originCache.set(fallback, origin);
    return origin;
  } catch {
    return fallback;
  }
}

// ── Markdown (the subset the content prompt asks for) ─────────────────────

type Inline = { text: string; bold?: boolean };
type Block =
  | { kind: "h2" | "h3" | "p"; inline: Inline[] }
  | { kind: "ul" | "ol"; items: Inline[][] };

function parseInline(s: string): Inline[] {
  // Links render as their text — generated posts carry no outbound links.
  const t = s.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/`([^`]+)`/g, "$1");
  const out: Inline[] = [];
  const re = /\*\*([^*]+)\*\*/g;
  let last = 0;
  for (let m = re.exec(t); m; m = re.exec(t)) {
    if (m.index > last) out.push({ text: t.slice(last, m.index) });
    out.push({ text: m[1], bold: true });
    last = m.index + m[0].length;
  }
  if (last < t.length) out.push({ text: t.slice(last) });
  return out
    .map((x) => ({ ...x, text: x.text.replace(/(^|\s)\*([^*]+)\*/g, "$1$2") }))
    .filter((x) => x.text);
}

export function parseMarkdown(md: string, title: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of md.replace(/\r/g, "").split(/\n{2,}/)) {
    const chunk = raw.trim();
    if (!chunk) continue;
    const lines = chunk.split("\n").map((l) => l.trim());
    if (lines.every((l) => /^[-*•]\s+/.test(l))) {
      blocks.push({ kind: "ul", items: lines.map((l) => parseInline(l.replace(/^[-*•]\s+/, ""))) });
      continue;
    }
    if (lines.every((l) => /^\d+[.)]\s+/.test(l))) {
      blocks.push({ kind: "ol", items: lines.map((l) => parseInline(l.replace(/^\d+[.)]\s+/, ""))) });
      continue;
    }
    const h = chunk.match(/^(#{1,4})\s+([\s\S]+)$/);
    if (h && lines.length === 1) {
      const text = h[2].trim();
      // The page already has the title as its H1 — drop a repeated one.
      if (h[1].length === 1 && text.toLowerCase() === title.toLowerCase()) continue;
      blocks.push({ kind: h[1].length >= 3 ? "h3" : "h2", inline: parseInline(text) });
      continue;
    }
    blocks.push({ kind: "p", inline: parseInline(lines.join(" ")) });
  }
  return blocks;
}

// ── Post model ────────────────────────────────────────────────────────────

export interface PostEntry {
  slug: string;
  title: string;
  description: string;
  keyword: string;
  published: string; // ISO
  modified: string; // ISO
  image: string; // site-root path of the JPEG, e.g. /blog/images/x.jpg
  imageWebp: string;
  imageAlt: string;
}

interface SiteInfo {
  repo: string;
  origin: string; // https://www.example.com
  siteName: string;
  next: boolean;
  cleanUrls: boolean;
}

async function siteInfo(repo: string, siteUrl: string): Promise<SiteInfo> {
  const next = await isNextAppRouter(repo);
  let cleanUrls = next;
  if (!next) {
    try {
      const v = JSON.parse(await fs.readFile(path.join(repo, "vercel.json"), "utf8"));
      cleanUrls = Boolean(v.cleanUrls);
    } catch {
      cleanUrls = false;
    }
  }
  const origin = await resolveOrigin(siteUrl);
  return { repo, origin, siteName: cardBrandFor(repo, new URL(origin).host).siteName, next, cleanUrls };
}

function postPath(site: SiteInfo, slug: string): string {
  return `/blog/${slug}${site.cleanUrls ? "" : ".html"}`;
}
function blogPath(site: SiteInfo): string {
  return site.cleanUrls ? "/blog" : "/blog/";
}

function postLd(site: SiteInfo, p: PostEntry) {
  const url = site.origin + postPath(site, p.slug);
  const org = { "@type": "Organization", name: site.siteName, url: site.origin + "/" };
  return [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      image: [site.origin + p.image],
      datePublished: p.published,
      dateModified: p.modified,
      author: org,
      publisher: org,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      keywords: p.keyword,
      inLanguage: "en-GB",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.origin + "/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: site.origin + blogPath(site) },
        { "@type": "ListItem", position: 3, name: p.title, item: url },
      ],
    },
  ];
}

function displayDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

// ── Static sites ──────────────────────────────────────────────────────────

function inlineHtml(xs: Inline[]): string {
  return xs.map((x) => (x.bold ? `<strong>${escapeText(x.text)}</strong>` : escapeText(x.text))).join("");
}

function blocksHtml(blocks: Block[]): string {
  return blocks
    .map((b) => {
      if ("items" in b) {
        return `<${b.kind}>${b.items.map((i) => `<li>${inlineHtml(i)}</li>`).join("")}</${b.kind}>`;
      }
      return `<${b.kind}>${inlineHtml(b.inline)}</${b.kind}>`;
    })
    .join("\n      ");
}

// Scoped typography. A site's global reset (e.g. Tailwind preflight) strips
// heading sizes and list markers, so restore hierarchy here without touching
// the rest of the page. Colours inherit from the site theme.
// Heading face per static site (default: Web-ly's Playfair Display).
const STATIC_DISPLAY: Record<string, string> = {
  "/Users/Shared/Webly/gameassistant-site":
    "--sentinel-display:var(--ga-font-display);--sentinel-display-case:uppercase;--sentinel-display-weight:700",
  "/Users/Shared/Webly/webly-northbound-visuals": '--sentinel-display:"Instrument Serif",Georgia,serif;--sentinel-display-weight:400',
  "/Users/Shared/Webly/Webly-Studio-Site": "--sentinel-display:var(--wl-sans);--sentinel-display-weight:700",
};

const staticStyle = (repo: string) => `<style>
      .sentinel-article,.sentinel-blog{--sentinel-display:"Playfair Display",Georgia,serif;${STATIC_DISPLAY[repo] ?? ""}}
      .sentinel-article h1,.sentinel-article h2,.sentinel-blog h1,.sentinel-blog h2{font-family:var(--sentinel-display);text-transform:var(--sentinel-display-case,none);font-weight:var(--sentinel-display-weight,700)}
      .sentinel-article{font-size:1.075rem;max-width:760px;margin:0 auto;padding:32px 20px 80px;line-height:1.7}
      .sentinel-article h1{font-size:2.5rem;line-height:1.15;margin:0 0 .75rem}
      .sentinel-article h2{font-size:1.6rem;line-height:1.25;margin:2.25rem 0 .75rem}
      .sentinel-article h3{font-size:1.2rem;font-weight:700;margin:1.75rem 0 .5rem}
      .sentinel-article p{margin:0 0 1.15rem}
      .sentinel-article ul,.sentinel-article ol{margin:0 0 1.15rem;padding-left:1.4rem}
      .sentinel-article ul{list-style:disc}.sentinel-article ol{list-style:decimal}
      .sentinel-article li{margin:.35rem 0}
      .sentinel-article .meta{opacity:.7;font-size:.9rem;margin:0 0 1.5rem}
      .sentinel-article figure{margin:0 0 2rem}
      .sentinel-article picture,.sentinel-blog picture{display:block}
      .sentinel-article img{display:block;width:100%;max-width:100%;height:auto;border-radius:12px;box-shadow:0 0 0 1px rgba(127,127,127,.2)}
      .sentinel-article .related{margin-top:3rem;padding-top:1.5rem;border-top:1px solid currentColor;border-color:rgba(127,127,127,.3)}
      .sentinel-article .related a{text-decoration:underline;text-underline-offset:3px}
      .sentinel-blog{max-width:1000px;margin:0 auto;padding:32px 20px 80px}
      .sentinel-blog h1{font-size:2.5rem;line-height:1.15;margin:0 0 2rem}
      .sentinel-blog ul{list-style:none;padding:0;margin:0;display:grid;gap:28px;grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
      .sentinel-blog img{display:block;width:100%;max-width:100%;height:auto;border-radius:10px;margin-bottom:.75rem;box-shadow:0 0 0 1px rgba(127,127,127,.2)}
      .sentinel-blog h2{font-size:1.25rem;line-height:1.3;margin:0 0 .4rem}
      .sentinel-blog p{margin:0;opacity:.75;font-size:.95rem;line-height:1.55}
      @media (max-width:640px){.sentinel-article h1,.sentinel-blog h1{font-size:2rem}.sentinel-article h2{font-size:1.4rem}}
    </style>`;

/**
 * Pull the site's own <head> (CSS/fonts), header and footer from its index.html
 * so posts render native. Generic — works for any Webly-built static site.
 * Every page-specific tag is stripped; the post supplies its own.
 */
// Shared header and footer kept between markers by the site's own build (Web-ly's
// scripts/layout.mjs). A page that has them is copied with them, so the site's
// build sees its posts as already up to date.
const CHROME = {
  header: ["<!-- site:header -->", "<!-- /site:header -->"],
  footer: ["<!-- site:footer -->", "<!-- /site:footer -->"],
} as const;
function marked(html: string, [open, close]: readonly [string, string]): string | null {
  const a = html.indexOf(open);
  const b = html.indexOf(close, a);
  return a >= 0 && b > a ? html.slice(a, b + close.length) : null;
}

async function loadSiteTemplate(
  repo: string,
  page = "index.html",
): Promise<{ htmlAttrs: string; head: string; header: string; footer: string; tail: string } | null> {
  try {
    const html = await fs.readFile(path.join(repo, page), "utf8");
    const $ = cheerio.load(html);
    $(
      [
        "head title",
        "head base",
        "head meta[name='description']",
        "head meta[name='robots']",
        "head meta[name^='twitter:']",
        "head meta[property^='og:']",
        "head meta[property^='article:']",
        "head link[rel='canonical']",
        "head link[rel='preload'][as='image']",
        "head script[type='application/ld+json']",
      ].join(", "),
    ).remove();
    const head = ($("head").html() ?? "").trim();
    if (!head) return null;
    // Preserve the <html> tag's attributes — theme colour tokens are often scoped to a class on it.
    const htmlEl = $("html").first();
    const attrs = htmlEl.length ? (htmlEl.attr() ?? {}) : {};
    const htmlAttrs = Object.entries(attrs)
      .map(([k, v]) => (v === "" ? k : `${k}="${escapeAttr(String(v))}"`))
      .join(" ");
    const headerEl = $("header").first().length ? $("header").first() : $("nav").first();
    const footerEl = $("footer").last();
    const header = marked(html, CHROME.header);
    const footer = marked(html, CHROME.footer);
    // With marked chrome, what follows the footer (the site's scripts) comes too.
    const end = footer ? html.indexOf(CHROME.footer[1]) + CHROME.footer[1].length : -1;
    const bodyEnd = html.lastIndexOf("</body>");
    return {
      htmlAttrs: htmlAttrs || 'lang="en-GB"',
      head,
      header: header ?? (headerEl.length ? $.html(headerEl) : ""),
      footer: footer ?? (footerEl.length ? $.html(footerEl) : ""),
      tail: end >= 0 && bodyEnd > end ? html.slice(end, bodyEnd).trim() : "",
    };
  } catch {
    return null;
  }
}

function headTags(site: SiteInfo, opts: {
  title: string;
  description: string;
  url: string;
  type: "article" | "website";
  image: string;
  imageAlt: string;
  post?: PostEntry;
  ld: unknown[];
}): string {
  const img = site.origin + opts.image;
  // Brand suffix on the <title> when it still fits a search result (~65 chars).
  const suffixed = `${opts.title} | ${site.siteName}`;
  const docTitle = opts.post && suffixed.length <= 65 ? suffixed : opts.title;
  const lines = [
    `<title>${escapeText(docTitle)}</title>`,
    `<meta name="description" content="${escapeAttr(opts.description)}">`,
    `<link rel="canonical" href="${escapeAttr(opts.url)}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large">`,
    `<meta property="og:type" content="${opts.type}">`,
    `<meta property="og:site_name" content="${escapeAttr(site.siteName)}">`,
    `<meta property="og:locale" content="en_GB">`,
    `<meta property="og:title" content="${escapeAttr(opts.title)}">`,
    `<meta property="og:description" content="${escapeAttr(opts.description)}">`,
    `<meta property="og:url" content="${escapeAttr(opts.url)}">`,
    `<meta property="og:image" content="${escapeAttr(img)}">`,
    `<meta property="og:image:type" content="image/jpeg">`,
    `<meta property="og:image:width" content="${CARD_W}">`,
    `<meta property="og:image:height" content="${CARD_H}">`,
    `<meta property="og:image:alt" content="${escapeAttr(opts.imageAlt)}">`,
  ];
  if (opts.post) {
    lines.push(
      `<meta property="article:published_time" content="${opts.post.published}">`,
      `<meta property="article:modified_time" content="${opts.post.modified}">`,
      `<meta property="article:tag" content="${escapeAttr(opts.post.keyword)}">`,
    );
  }
  lines.push(
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttr(opts.title)}">`,
    `<meta name="twitter:description" content="${escapeAttr(opts.description)}">`,
    `<meta name="twitter:image" content="${escapeAttr(img)}">`,
    `<meta name="twitter:image:alt" content="${escapeAttr(opts.imageAlt)}">`,
    ...opts.ld.map((x) => `<script type="application/ld+json">${scriptJson(x)}</script>`),
  );
  return lines.join("\n    ");
}

async function staticPage(site: SiteInfo, head: string, main: string): Promise<string> {
  // A site that keeps its own blog page dresses its posts like that page.
  const tpl = await loadSiteTemplate(site.repo, (await ownBlogPage(site.repo)) ? "blog/index.html" : "index.html");
  if (tpl) {
    // Site's <html> attrs + head (with <base href="/"> so relative assets resolve
    // from the root, not /blog/), site header + footer around the content. Top
    // padding clears a fixed/sticky site nav.
    return `<!doctype html>
<html ${tpl.htmlAttrs}>
  <head>
    <base href="/">
    ${head}
    ${tpl.head}
    ${staticStyle(site.repo)}
  </head>
  <body>
    ${tpl.header}
    <main style="padding-top:6rem">
    ${main}
    </main>
    ${tpl.footer}${tpl.tail ? `\n    ${tpl.tail}` : ""}
  </body>
</html>
`;
  }
  return `<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${head}
    ${staticStyle(site.repo)}
  </head>
  <body style="font-family:system-ui,sans-serif">
    <main>
    ${main}
    </main>
  </body>
</html>
`;
}

function heroHtml(p: PostEntry, eager: boolean): string {
  const loading = eager ? `fetchpriority="high"` : `loading="lazy"`;
  return `<picture><source srcset="${p.imageWebp}" type="image/webp"><img src="${p.image}" alt="${escapeAttr(p.imageAlt)}" title="${escapeAttr(p.title)}" width="${CARD_W}" height="${CARD_H}" ${loading} decoding="async"></picture>`;
}

async function renderStaticPost(site: SiteInfo, p: PostEntry, blocks: Block[], related: PostEntry[]) {
  const url = site.origin + postPath(site, p.slug);
  const head = headTags(site, {
    title: p.title,
    description: p.description,
    url,
    type: "article",
    image: p.image,
    imageAlt: p.imageAlt,
    post: p,
    ld: postLd(site, p),
  });
  const rel = related.length
    ? `<aside class="related"><h2>More from the blog</h2><ul>${related
        .map((r) => `<li><a href="${postPath(site, r.slug)}">${escapeText(r.title)}</a></li>`)
        .join("")}</ul><p><a href="${blogPath(site)}">All posts</a></p></aside>`
    : `<aside class="related"><p><a href="${blogPath(site)}">All posts</a></p></aside>`;
  const main = `<article class="sentinel-article">
      <h1>${escapeText(p.title)}</h1>
      <p class="meta"><time datetime="${p.published}">${displayDate(p.published)}</time></p>
      <figure>${heroHtml(p, true)}</figure>
      ${blocksHtml(blocks)}
      ${rel}
    </article>`;
  return staticPage(site, head, main);
}

const POSTS_MARKERS = ["<!-- sentinel:posts -->", "<!-- /sentinel:posts -->"] as const;

/** The site's own blog page, if it asks Sentinel to fill a marked list in it rather than replace it. */
async function ownBlogPage(repo: string): Promise<{ html: string; card: string } | null> {
  const html = await fs.readFile(path.join(repo, "blog/index.html"), "utf8").catch(() => null);
  if (!html || !marked(html, POSTS_MARKERS)) return null;
  // A script the browser doesn't run, so its {{url}} isn't a link on the page.
  const card = html.match(/<script type="text\/html" id="sentinel-card">([\s\S]*?)<\/script>/)?.[1].trim();
  return card ? { html, card } : null;
}

/** The site's own blog page with the marked list rebuilt from the manifest, newest first. */
function fillOwnBlogPage(site: SiteInfo, page: { html: string; card: string }, posts: PostEntry[]): string {
  const values = (p: PostEntry): Record<string, string> => ({
    url: escapeAttr(postPath(site, p.slug)),
    title: escapeText(p.title),
    description: escapeText(p.description),
    date: escapeAttr(p.published.slice(0, 10)),
    dateText: escapeText(displayDate(p.published)),
  });
  const cards = posts.map((p) => {
    const v = values(p);
    return page.card.replace(/\{\{(\w+)\}\}/g, (m, k: string) => v[k] ?? m);
  });
  const [open, close] = POSTS_MARKERS;
  const a = page.html.indexOf(open);
  const b = page.html.indexOf(close, a);
  // The close marker's own indentation is kept, so the page reads as before.
  const indent = page.html.slice(page.html.lastIndexOf("\n", b) + 1, b);
  const pad = /^\s*$/.test(indent) ? indent : "";
  return `${page.html.slice(0, a + open.length)}\n${cards.map((c) => pad + c).join("\n")}\n${pad}${page.html.slice(b)}`;
}

async function renderStaticIndex(site: SiteInfo, posts: PostEntry[]) {
  const title = `Blog | ${site.siteName}`;
  const description = `Guides and advice from ${site.siteName}.`;
  const latest = posts[0];
  const head = headTags(site, {
    title,
    description,
    url: site.origin + blogPath(site),
    type: "website",
    image: latest?.image ?? "/og.jpg",
    imageAlt: latest?.imageAlt ?? site.siteName,
    ld: [
      {
        "@context": "https://schema.org",
        "@type": "Blog",
        name: title,
        url: site.origin + blogPath(site),
        blogPost: posts.map((p) => ({
          "@type": "BlogPosting",
          headline: p.title,
          url: site.origin + postPath(site, p.slug),
          datePublished: p.published,
        })),
      },
    ],
  });
  const main = `<section class="sentinel-blog">
      <h1>Blog</h1>
      <ul>
        ${posts
          .map(
            (p) => `<li><a href="${postPath(site, p.slug)}">${heroHtml(p, false)}<h2>${escapeText(p.title)}</h2></a><p>${escapeText(p.description)}</p></li>`,
          )
          .join("\n        ")}
      </ul>
    </section>`;
  return staticPage(site, head, main);
}

/** Add/refresh the blog + post URLs in sitemap.xml (creating it if missing); drop removed posts. */
async function syncSitemap(site: SiteInfo, posts: PostEntry[], removedSlugs: string[]) {
  const file = path.join(site.repo, "sitemap.xml");
  let xml = (await exists(file))
    ? await fs.readFile(file, "utf8")
    : `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site.origin}/</loc></url>\n</urlset>\n`;
  const drop = (loc: string) => {
    const re = new RegExp(`\\s*<url>\\s*<loc>${loc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}</loc>[\\s\\S]*?</url>`, "g");
    xml = xml.replace(re, "");
  };
  for (const s of removedSlugs) drop(site.origin + postPath(site, s));
  // The blog page as the sitemap already lists it (/blog or /blog/), so it isn't listed twice.
  const blogLoc =
    [blogPath(site), "/blog/", "/blog"].map((p) => site.origin + p).find((l) => xml.includes(`<loc>${l}</loc>`)) ??
    site.origin + blogPath(site);
  const entries: { loc: string; lastmod: string }[] = [
    { loc: blogLoc, lastmod: (posts[0]?.modified ?? new Date().toISOString()).slice(0, 10) },
    ...posts.map((p) => ({ loc: site.origin + postPath(site, p.slug), lastmod: p.modified.slice(0, 10) })),
  ];
  for (const e of entries) {
    drop(e.loc);
    xml = xml.replace(/\s*<\/urlset>/, `\n  <url><loc>${e.loc}</loc><lastmod>${e.lastmod}</lastmod></url>\n</urlset>`);
  }
  await fs.writeFile(file, xml, "utf8");

  // robots.txt should point at it.
  const robots = path.join(site.repo, "robots.txt");
  const line = `Sitemap: ${site.origin}/sitemap.xml`;
  const cur = (await exists(robots)) ? await fs.readFile(robots, "utf8") : "User-agent: *\nAllow: /\n";
  const next = /^Sitemap:.*$/im.test(cur) ? cur.replace(/^Sitemap:.*$/im, line) : `${cur.trimEnd()}\n\n${line}\n`;
  if (next !== cur) await fs.writeFile(robots, next, "utf8");
}

// ── Next.js sites ─────────────────────────────────────────────────────────

interface NextShell {
  imports: string;
  navJsx: string; // '' if the site's root layout already renders nav globally
  footerJsx: string; // '' if the site has no shared footer component
  mainClass: string;
  articleClass: string;
  h1Class: string;
  h2Class: string;
  h3Class: string;
  pClass: string;
  listClass: string;
  metaClass: string;
  linkClass: string;
  cardTitleClass: string;
}

// Per-site shells for the Next.js sites this has been built and verified
// against. A Next.js site not listed here still gets a working, tagged post —
// just without that site's own nav/footer/typography, since there is no generic
// way to discover a site's shared shell components. Add an entry for each new
// Next.js site as it's wired into Sentinel's write path.
const NEXT_SITE_SHELLS: Record<string, NextShell> = {
  "/Users/Shared/Webly/Fresh-Step": {
    imports: `import { Nav } from "@/components/Nav";\nimport { Footer } from "@/components/Footer";`,
    navJsx: "<Nav />",
    footerJsx: "<Footer />",
    mainClass: "bg-ink",
    articleClass: "container-x max-w-2xl pt-32 pb-24",
    h1Class: "font-display text-4xl md:text-5xl text-cream mb-4",
    h2Class: "font-display text-2xl text-gold mt-10 mb-3",
    h3Class: "font-semibold text-lg text-cream mt-8 mb-2",
    pClass: "text-muted leading-relaxed mb-5",
    listClass: "text-muted leading-relaxed mb-5 pl-6 space-y-2",
    metaClass: "text-muted text-sm mb-8",
    linkClass: "text-gold underline underline-offset-4",
    cardTitleClass: "font-display text-xl text-cream mt-3 mb-2",
  },
  "/Users/Shared/Webly/Horizn-Site/website": {
    imports: `import Footer from "@/components/Footer";`,
    navJsx: "", // SiteNav is rendered globally by app/layout.tsx
    footerJsx: "<Footer />",
    mainClass: "min-h-screen bg-bg",
    articleClass: "max-w-3xl mx-auto px-5 sm:px-8 pt-28 pb-16 sm:pt-32",
    h1Class: "text-4xl font-extrabold tracking-tight text-text mb-4",
    h2Class: "text-2xl font-bold text-text mt-10 mb-3",
    h3Class: "text-lg font-bold text-text mt-8 mb-2",
    pClass: "text-text-muted leading-relaxed mb-5",
    listClass: "text-text-muted leading-relaxed mb-5 pl-6 space-y-2",
    metaClass: "text-text-dim text-sm mb-8",
    linkClass: "text-accent underline underline-offset-4",
    cardTitleClass: "text-xl font-bold text-text mt-3 mb-2",
  },
};

const GENERIC_NEXT_SHELL: NextShell = {
  imports: "",
  navJsx: "",
  footerJsx: "",
  mainClass: "min-h-screen",
  articleClass: "max-w-2xl mx-auto px-6 py-24",
  h1Class: "text-4xl font-bold mb-4",
  h2Class: "text-2xl font-bold mt-10 mb-3",
  h3Class: "text-lg font-bold mt-8 mb-2",
  pClass: "leading-relaxed mb-5",
  listClass: "leading-relaxed mb-5 pl-6 space-y-2",
  metaClass: "text-sm opacity-70 mb-8",
  linkClass: "underline underline-offset-4",
  cardTitleClass: "text-xl font-bold mt-3 mb-2",
};

// Text goes into the TSX as JSON string literals — valid JS, so arbitrary
// generated prose can't break out of the source.
const lit = (s: string) => `{${JSON.stringify(s)}}`;

function inlineJsx(xs: Inline[]): string {
  return xs.map((x) => (x.bold ? `<strong>${lit(x.text)}</strong>` : lit(x.text))).join("");
}

function blocksJsx(blocks: Block[], shell: NextShell): string {
  return blocks
    .map((b) => {
      if ("items" in b) {
        const marker = b.kind === "ul" ? "list-disc" : "list-decimal";
        return `        <${b.kind} className="${shell.listClass} ${marker}">\n${b.items
          .map((i) => `          <li>${inlineJsx(i)}</li>`)
          .join("\n")}\n        </${b.kind}>`;
      }
      const cls = b.kind === "h2" ? shell.h2Class : b.kind === "h3" ? shell.h3Class : shell.pClass;
      return `        <${b.kind} className="${cls}">${inlineJsx(b.inline)}</${b.kind}>`;
    })
    .join("\n");
}

function nextMetadata(site: SiteInfo, o: {
  title: string;
  description: string;
  url: string;
  image: string;
  imageAlt: string;
  post?: PostEntry;
}): string {
  const md = {
    title: o.title,
    description: o.description,
    ...(o.post ? { keywords: [o.post.keyword] } : {}),
    alternates: { canonical: o.url },
    robots: { index: true, follow: true, "max-image-preview": "large" },
    openGraph: {
      type: o.post ? "article" : "website",
      url: o.url,
      siteName: site.siteName,
      locale: "en_GB",
      title: o.title,
      description: o.description,
      ...(o.post
        ? { publishedTime: o.post.published, modifiedTime: o.post.modified, tags: [o.post.keyword] }
        : {}),
      images: [{ url: site.origin + o.image, width: CARD_W, height: CARD_H, alt: o.imageAlt, type: "image/jpeg" }],
    },
    twitter: {
      card: "summary_large_image",
      title: o.title,
      description: o.description,
      images: [{ url: site.origin + o.image, alt: o.imageAlt }],
    },
  };
  return JSON.stringify(md, null, 2);
}

function heroJsx(p: PostEntry, eager: boolean, extraClass = ""): string {
  const loading = eager ? `fetchPriority="high"` : `loading="lazy"`;
  return `<picture className="block">
          <source srcSet=${JSON.stringify(p.imageWebp)} type="image/webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src=${JSON.stringify(p.image)} alt=${lit(p.imageAlt)} title=${lit(p.title)} width={${CARD_W}} height={${CARD_H}} ${loading} decoding="async" className="block w-full max-w-full h-auto rounded-xl ring-1 ring-white/10${extraClass}" />
        </picture>`;
}

function renderNextPost(site: SiteInfo, p: PostEntry, blocks: Block[], related: PostEntry[]): string {
  const shell = NEXT_SITE_SHELLS[site.repo] ?? GENERIC_NEXT_SHELL;
  const url = site.origin + postPath(site, p.slug);
  const rel = related.length
    ? `        <aside className="mt-12 pt-6 border-t border-white/10">
          <h2 className="${shell.h2Class}">More from the blog</h2>
          <ul className="${shell.listClass} list-disc">
${related.map((r) => `            <li><Link href=${JSON.stringify(postPath(site, r.slug))} className="${shell.linkClass}">${lit(r.title)}</Link></li>`).join("\n")}
          </ul>
          <p className="${shell.pClass}"><Link href="/blog" className="${shell.linkClass}">All posts</Link></p>
        </aside>`
    : `        <p className="${shell.pClass} mt-12"><Link href="/blog" className="${shell.linkClass}">All posts</Link></p>`;

  return `// Generated by Webly Sentinel — edits here are overwritten when the post is re-rendered.
import type { Metadata } from "next";
import Link from "next/link";
${shell.imports}

export const metadata: Metadata = ${nextMetadata(site, { title: p.title, description: p.description, url, image: p.image, imageAlt: p.imageAlt, post: p })};

const jsonLd = ${JSON.stringify(postLd(site, p))};

export default function BlogPost() {
  return (
    <main className="${shell.mainClass}">
      ${shell.navJsx}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\\\u003c") }} />
      <article className="${shell.articleClass}">
        <h1 className="${shell.h1Class}">${lit(p.title)}</h1>
        <p className="${shell.metaClass}"><time dateTime=${JSON.stringify(p.published)}>${lit(displayDate(p.published))}</time></p>
        <figure className="mb-10">
        ${heroJsx(p, true)}
        </figure>
${blocksJsx(blocks, shell)}
${rel}
      </article>
      ${shell.footerJsx}
    </main>
  );
}
`;
}

function renderNextIndex(site: SiteInfo, posts: PostEntry[]): string {
  const shell = NEXT_SITE_SHELLS[site.repo] ?? GENERIC_NEXT_SHELL;
  const latest = posts[0];
  const url = site.origin + "/blog";
  return `// Generated by Webly Sentinel from ./posts.ts — rebuilt whenever a post is published or reverted.
import type { Metadata } from "next";
import Link from "next/link";
${shell.imports}
import { posts } from "./posts";

export const metadata: Metadata = ${nextMetadata(site, {
    title: `Blog | ${site.siteName}`,
    description: `Guides and advice from ${site.siteName}.`,
    url,
    image: latest?.image ?? "/og.jpg",
    imageAlt: latest?.imageAlt ?? site.siteName,
  })};

export default function BlogIndex() {
  return (
    <main className="${shell.mainClass}">
      ${shell.navJsx}
      <section className="${shell.articleClass.replace(/max-w-\S+/, "max-w-5xl")}">
        <h1 className="${shell.h1Class} mb-10">Blog</h1>
        <ul className="grid gap-10 sm:grid-cols-2">
          {posts.map((p) => (
            <li key={p.slug}>
              <Link href={\`/blog/\${p.slug}\`} className="block group">
                <picture className="block">
                  <source srcSet={p.imageWebp} type="image/webp" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.imageAlt} width={${CARD_W}} height={${CARD_H}} loading="lazy" decoding="async" className="block w-full max-w-full h-auto rounded-xl ring-1 ring-white/10" />
                </picture>
                <h2 className="${shell.cardTitleClass}">{p.title}</h2>
              </Link>
              <p className="${shell.pClass}">{p.description}</p>
            </li>
          ))}
        </ul>
      </section>
      ${shell.footerJsx}
    </main>
  );
}
`;
}

function renderNextManifest(posts: PostEntry[]): string {
  return `// Generated by Webly Sentinel — every Sentinel blog post on this site, newest first.
// Read by app/blog/page.tsx and app/sitemap.ts.
export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  keyword: string;
  published: string;
  modified: string;
  image: string;
  imageWebp: string;
  imageAlt: string;
}

export const posts: BlogPost[] = ${JSON.stringify(posts, null, 2)};
`;
}

// ── Manifest ──────────────────────────────────────────────────────────────

function manifestFile(site: SiteInfo): string {
  return site.next ? path.join(site.repo, "app/blog/posts.ts") : path.join(site.repo, "blog/posts.json");
}

async function readManifest(site: SiteInfo): Promise<PostEntry[]> {
  try {
    const raw = await fs.readFile(manifestFile(site), "utf8");
    const json = site.next ? raw.slice(raw.indexOf("= [") + 2, raw.lastIndexOf("]") + 1) : raw;
    return JSON.parse(json) as PostEntry[];
  } catch {
    return [];
  }
}

async function writeManifestAndIndex(site: SiteInfo, posts: PostEntry[], removedSlugs: string[]) {
  posts.sort((a, b) => b.published.localeCompare(a.published));
  if (site.next) {
    await fs.mkdir(path.join(site.repo, "app/blog"), { recursive: true });
    await fs.writeFile(manifestFile(site), renderNextManifest(posts), "utf8");
    await fs.writeFile(path.join(site.repo, "app/blog/page.tsx"), renderNextIndex(site, posts), "utf8");
  } else {
    await fs.mkdir(path.join(site.repo, "blog"), { recursive: true });
    await fs.writeFile(manifestFile(site), JSON.stringify(posts, null, 2) + "\n", "utf8");
    const own = await ownBlogPage(site.repo);
    await fs.writeFile(path.join(site.repo, "blog/index.html"), own ? fillOwnBlogPage(site, own, posts) : await renderStaticIndex(site, posts), "utf8");
    await syncSitemap(site, posts, removedSlugs);
  }
}

// ── Entry points used by the Webly channel ────────────────────────────────

/** The slug a content change is (or was) published under. */
export function changeSlug(change: ChangeRow): string {
  const after = change.after ?? {};
  return (
    (after.slug as string) ||
    slugify((after.keyword as string) || (after.title as string) || "")
  );
}

function imageDir(site: SiteInfo): string {
  return site.next ? path.join(site.repo, "public/blog/images") : path.join(site.repo, "blog/images");
}

/** Write (or re-render) a content change as a post. Returns false if the change has no title. */
export async function writePost(repo: string, siteUrl: string, change: ChangeRow): Promise<boolean> {
  const after = change.after ?? {};
  const title = ((after.title as string) ?? "").trim();
  const body = ((after.body as string) ?? "").trim();
  if (!title) return false;
  const site = await siteInfo(repo, siteUrl);
  const slug = changeSlug(change);
  const keyword = ((after.keyword as string) ?? "").trim() || title;
  const description = ((after.metaDescription as string) ?? "").trim();
  const published = (after.published as string) || change.published_at || change.created_at;
  const modified = new Date().toISOString();
  const imageName = slugify(keyword, 70);

  // Hero / share card, named after the target keyword.
  const brand = cardBrandFor(repo, site.siteName);
  const { jpg, webp } = await renderPostCard(brand, {
    title,
    description,
    keyword,
    pageUrl: site.origin + postPath(site, slug),
    year: new Date(published).getFullYear(),
  });
  await fs.mkdir(imageDir(site), { recursive: true });
  await fs.writeFile(path.join(imageDir(site), `${imageName}.jpg`), jpg);
  await fs.writeFile(path.join(imageDir(site), `${imageName}.webp`), webp);

  const entry: PostEntry = {
    slug,
    title,
    description,
    keyword,
    published,
    modified,
    image: `/blog/images/${imageName}.jpg`,
    imageWebp: `/blog/images/${imageName}.webp`,
    imageAlt: `${title} — ${site.siteName}`,
  };
  const posts = (await readManifest(site)).filter((p) => p.slug !== slug);
  const related = posts
    .slice()
    .sort((a, b) => b.published.localeCompare(a.published))
    .slice(0, 3);
  const blocks = parseMarkdown(body, title);

  if (site.next) {
    const dir = path.join(repo, "app", "blog", slug);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, "page.tsx"), renderNextPost(site, entry, blocks, related), "utf8");
  } else {
    await fs.mkdir(path.join(repo, "blog"), { recursive: true });
    await fs.writeFile(path.join(repo, "blog", `${slug}.html`), await renderStaticPost(site, entry, blocks, related), "utf8");
  }
  await writeManifestAndIndex(site, [...posts, entry], []);
  return true;
}

/** Remove a published post (revert). */
export async function removePost(repo: string, siteUrl: string, change: ChangeRow): Promise<boolean> {
  const site = await siteInfo(repo, siteUrl);
  const slug = changeSlug(change);
  const posts = await readManifest(site);
  const gone = posts.find((p) => p.slug === slug);
  try {
    if (site.next) await fs.rm(path.join(repo, "app", "blog", slug), { recursive: true, force: true });
    else await fs.rm(path.join(repo, "blog", `${slug}.html`), { force: true });
    if (gone) {
      for (const img of [gone.image, gone.imageWebp]) {
        await fs.rm(path.join(imageDir(site), path.basename(img)), { force: true });
      }
    }
  } catch {
    return false;
  }
  await writeManifestAndIndex(site, posts.filter((p) => p.slug !== slug), [slug]);
  return true;
}
