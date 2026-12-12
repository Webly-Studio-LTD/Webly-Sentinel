// A static site that keeps its own blog page (Web-ly): Sentinel fills only the
// marked list on it and dresses its posts like that page. Sites without the
// markers get the page Sentinel builds, as before. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { writePost } from "../lib/blog";
import type { ChangeRow } from "../lib/console-db";

// ".invalid" never resolves, so the origin falls back to https://<host> without the network.
const HOST = "example.invalid";
const ORIGIN = `https://${HOST}`;

const HEADER = `<!-- site:header -->
<header class="wl-hdr"><a class="on" href="/blog/" data-nav="blog" aria-current="page">Blog</a></header>
<!-- /site:header -->`;
const FOOTER = `<!-- site:footer -->
<footer class="wl-ftr">Footer</footer>
<!-- /site:footer -->`;

const blogPage = (list: string) => `<!doctype html>
<html class="light" lang="en-GB">
  <head>
    <meta charset="utf-8"/>
    <title>The blog</title>
    <link rel="canonical" href="${ORIGIN}/blog/"/>
    <link rel="stylesheet" href="/css/site.css"/>
  </head>
  <body>
${HEADER}
    <main class="blog-wrap">
      <h1>Our own heading</h1>
      <p class="lede">Our own words.</p>
      <!-- sentinel:posts -->
${list}
      <!-- /sentinel:posts -->
      <script type="text/html" id="sentinel-card"><a class="post" href="{{url}}"><h2>{{title}}</h2><time class="date" datetime="{{date}}">{{dateText}}</time><p>{{description}}</p></a></script>
    </main>
${FOOTER}
  <script src="/js/site.js" defer></script>
</body>
</html>
`;

function site(withMarkers: boolean) {
  const repo = mkdtempSync(path.join(tmpdir(), "sentinel-own-page-"));
  mkdirSync(path.join(repo, "blog"));
  writeFileSync(path.join(repo, "vercel.json"), JSON.stringify({ cleanUrls: true }));
  writeFileSync(path.join(repo, "index.html"), `<!doctype html><html lang="en-GB"><head><title>Home</title><link rel="stylesheet" href="/home.css"></head><body><header>Home header</header><main></main><footer>Home footer</footer></body></html>`);
  const old = { slug: "an-older-post", title: "An Older Post", description: "Written by hand.", keyword: "older post", published: "2026-07-15T00:00:00.000Z", modified: "2026-07-15T00:00:00.000Z", image: "/assets/og-image.png", imageWebp: "/assets/og-image.png", imageAlt: "Old" };
  writeFileSync(path.join(repo, "blog/posts.json"), JSON.stringify([old], null, 2));
  writeFileSync(path.join(repo, "blog/index.html"), withMarkers ? blogPage(`      <a class="post" href="blog/an-older-post"><h2>An Older Post</h2></a>`) : blogPage("").replace(/<!-- \/?sentinel:posts -->\n/g, ""));
  writeFileSync(path.join(repo, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${ORIGIN}/</loc></url>\n  <url><loc>${ORIGIN}/blog/</loc></url>\n  <url><loc>${ORIGIN}/blog/an-older-post</loc></url>\n</urlset>\n`);
  return repo;
}

const change = {
  id: "c1",
  kind: "content",
  created_at: "2026-12-14T06:00:00.000Z",
  published_at: "2026-12-14T06:01:00.000Z",
  after: { title: "What Is AI Search? <A Plain Guide>", body: "## Why it matters\n\nBecause & so on.", metaDescription: "A short guide.", keyword: "what is ai search", slug: "what-is-ai-search" },
} as unknown as ChangeRow;

test("a site's own blog page keeps its words; only the marked list is rebuilt, newest first", async () => {
  const repo = site(true);
  assert.equal(await writePost(repo, HOST, change), true);
  const page = readFileSync(path.join(repo, "blog/index.html"), "utf8");
  assert.match(page, /<h1>Our own heading<\/h1>/);
  assert.match(page, /<title>The blog<\/title>/, "the page's own head is kept");
  const list = page.slice(page.indexOf("<!-- sentinel:posts -->"), page.indexOf("<!-- /sentinel:posts -->"));
  const cards = list.match(/<a class="post"[^]*?<\/a>/g) ?? [];
  assert.equal(cards.length, 2);
  assert.match(cards[0], /href="\/blog\/what-is-ai-search"/);
  assert.match(cards[0], /<h2>What Is AI Search\? &lt;A Plain Guide&gt;<\/h2>/, "escaped");
  assert.match(cards[0], /datetime="2026-12-14">14 December 2026</, "the real publish date");
  assert.match(cards[1], /href="\/blog\/an-older-post"/, "the hand-written post stays");
  assert.match(page, /<script type="text\/html" id="sentinel-card">/, "the card template stays for next time");
});

test("its posts wear the blog page's own header, footer and scripts, markers and all", async () => {
  const repo = site(true);
  await writePost(repo, HOST, change);
  const post = readFileSync(path.join(repo, "blog/what-is-ai-search.html"), "utf8");
  assert.ok(post.includes(HEADER), "header copied with its markers, blog marked current");
  assert.ok(post.includes(FOOTER));
  assert.ok(post.includes(`<script src="/js/site.js" defer></script>`));
  assert.ok(post.includes(`href="/css/site.css"`));
  assert.ok(!post.includes("Home header"), "not the home page's header");
  assert.ok(!post.includes("<title>The blog</title>"), "the blog page's own title is left out");
  assert.match(post, /<time datetime="2026-12-14T06:01:00.000Z">/);
});

test("the sitemap keeps the blog page as it lists it (/blog/), once", async () => {
  const repo = site(true);
  await writePost(repo, HOST, change);
  const xml = readFileSync(path.join(repo, "sitemap.xml"), "utf8");
  assert.equal(xml.split(`<loc>${ORIGIN}/blog/</loc>`).length - 1, 1);
  assert.ok(!xml.includes(`<loc>${ORIGIN}/blog</loc>`));
  assert.ok(xml.includes(`<loc>${ORIGIN}/blog/what-is-ai-search</loc>`));
  assert.equal(xml.split(`<loc>${ORIGIN}/blog/an-older-post</loc>`).length - 1, 1);
});

test("without the markers the blog page is Sentinel's own, as before", async () => {
  const repo = site(false);
  await writePost(repo, HOST, change);
  const page = readFileSync(path.join(repo, "blog/index.html"), "utf8");
  assert.match(page, /<section class="sentinel-blog">/);
  assert.ok(!page.includes("Our own heading"));
  const post = readFileSync(path.join(repo, "blog/what-is-ai-search.html"), "utf8");
  assert.ok(post.includes("Home header"), "posts take the home page's shell");
});
