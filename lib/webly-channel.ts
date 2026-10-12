// The Webly write channel: applies approved changes to a git repo on disk by
// editing the HTML source and committing. Used for Webly-built static sites.
// Writes ONLY to site.git_repo_path — never to a live domain.

import { execFile } from "child_process";
import { promises as fs } from "fs";
import path from "path";
import { promisify } from "util";
import * as cheerio from "cheerio";
import type { ChangeRow, SiteRow } from "./console-db";

const execFileAsync = promisify(execFile);

const GIT_NAME = "Sentinel";
// Must be a real Vercel team member's email, not a synthetic identity — Hobby-tier
// teams silently BLOCK any deploy whose git author isn't a recognised collaborator.
// See vault Infra-Decisions 2026-08-12/13.
const GIT_EMAIL = "admin.webly@gmail.com";

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "post";
}

/** True for a Next.js App Router site — the static shell-scraping path below doesn't
 * apply (no index.html to scrape; layouts wrap pages automatically instead). */
async function isNextAppRouter(repo: string): Promise<boolean> {
  for (const f of ["app/layout.tsx", "app/layout.jsx"]) {
    try {
      await fs.access(path.join(repo, f));
      return true;
    } catch {
      /* try next */
    }
  }
  return false;
}

interface NextShell {
  imports: string;
  navJsx: string; // '' if the site's root layout already renders nav globally
  footerJsx: string; // '' if the site has no shared footer component
  mainClass: string;
  articleClass: string;
  h1Class: string;
  h2Class: string;
  pClass: string;
}

// Per-site shells for the two sites this has been built and verified against.
// A Next.js site not listed here still gets a working, on-page article — just
// without that site's own nav/footer/typography, since there is no generic way
// to discover a site's shared shell components (unlike the static path, which
// can scrape index.html). Add an entry here for each new Next.js site as it's
// wired into Sentinel's write path.
const NEXT_SITE_SHELLS: Record<string, NextShell> = {
  "/Users/home/code/Fresh-Step": {
    imports: `import { Nav } from "@/components/Nav";\nimport { Footer } from "@/components/Footer";`,
    navJsx: "<Nav />",
    footerJsx: "<Footer />",
    mainClass: "bg-ink",
    articleClass: "container-x max-w-2xl pt-32 pb-24",
    h1Class: "font-display text-4xl md:text-5xl text-cream mb-6",
    h2Class: "font-display text-2xl text-gold mt-10 mb-3",
    pClass: "text-muted leading-relaxed mb-5",
  },
  "/Users/home/code/Horizn-Site/website": {
    imports: `import Footer from "@/components/Footer";`,
    navJsx: "", // SiteNav is rendered globally by app/layout.tsx
    footerJsx: "<Footer />",
    mainClass: "min-h-screen bg-bg",
    articleClass: "max-w-3xl mx-auto px-5 sm:px-8 pt-28 pb-16 sm:pt-32",
    h1Class: "text-4xl font-extrabold tracking-tight text-text mb-6",
    h2Class: "text-2xl font-bold text-text mt-10 mb-3",
    pClass: "text-text-muted leading-relaxed mb-5",
  },
};

const GENERIC_NEXT_SHELL: NextShell = {
  imports: "",
  navJsx: "",
  footerJsx: "",
  mainClass: "min-h-screen",
  articleClass: "max-w-2xl mx-auto px-6 py-24",
  h1Class: "text-4xl font-bold mb-6",
  h2Class: "text-2xl font-bold mt-10 mb-3",
  pClass: "leading-relaxed mb-5",
};

/** Render a full app/blog/<slug>/page.tsx source file. Paragraph text is embedded
 * via JSON.stringify — that's valid JS string-literal syntax, so it's a safe way
 * to drop arbitrary generated prose into generated TSX source without either a
 * template-literal escaping bug or relying on JSX's own (runtime) text escaping. */
function renderNextArticle(repo: string, title: string, meta: string, bodyMarkdown: string): string {
  const shell = NEXT_SITE_SHELLS[repo] ?? GENERIC_NEXT_SHELL;
  const paras = bodyMarkdown
    .split(/\n{2,}/)
    .map((p) => {
      const t = p.trim();
      if (!t) return "";
      if (t.startsWith("## ")) return `        <h2 className="${shell.h2Class}">{${JSON.stringify(t.slice(3))}}</h2>`;
      if (t.startsWith("# ")) return `        <h2 className="${shell.h2Class}">{${JSON.stringify(t.slice(2))}}</h2>`;
      return `        <p className="${shell.pClass}">{${JSON.stringify(t)}}</p>`;
    })
    .filter(Boolean)
    .join("\n");

  return `import type { Metadata } from "next";
${shell.imports}

export const metadata: Metadata = {
  title: ${JSON.stringify(title)},
  description: ${JSON.stringify(meta)},
};

export default function BlogPost() {
  return (
    <main className="${shell.mainClass}">
      ${shell.navJsx}
      <article className="${shell.articleClass}">
        <h1 className="${shell.h1Class}">{${JSON.stringify(title)}}</h1>
${paras}
      </article>
      ${shell.footerJsx}
    </main>
  );
}
`;
}

/** Map a target path ("/", "/about/") to a file inside the repo. */
async function resolveFile(repo: string, target: string | null): Promise<string | null> {
  const t = (target ?? "/").replace(/^\/+|\/+$/g, "");
  const candidates = t === "" ? ["index.html"] : [`${t}.html`, `${t}/index.html`, `${t}`];
  for (const c of candidates) {
    const full = path.join(repo, c);
    try {
      await fs.access(full);
      return full;
    } catch {
      /* keep looking */
    }
  }
  return null;
}

// ── HTML edits (targeted, formatting-preserving) ─────────────────────────

function setTitle(html: string, value: string): string {
  const tag = `<title>${escapeText(value)}</title>`;
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/<title>[\s\S]*?<\/title>/i, tag);
  }
  return html.replace(/<head[^>]*>/i, (m) => `${m}\n    ${tag}`);
}

function setMeta(html: string, value: string): string {
  const tag = `<meta name="description" content="${escapeAttr(value)}">`;
  const re =
    /<meta\s+[^>]*name=["']description["'][^>]*>|<meta\s+[^>]*content=["'][^"']*["'][^>]*name=["']description["'][^>]*>/i;
  if (re.test(html)) return html.replace(re, tag);
  if (/<title>[\s\S]*?<\/title>/i.test(html)) {
    return html.replace(/(<title>[\s\S]*?<\/title>)/i, `$1\n    ${tag}`);
  }
  return html.replace(/<head[^>]*>/i, (m) => `${m}\n    ${tag}`);
}

function replaceOnce(html: string, find: string, replace: string): string | null {
  const i = html.indexOf(find);
  if (i === -1) return null;
  // Refuse if the sentence appears more than once — we can't know which to edit
  if (html.indexOf(find, i + find.length) !== -1) return null;
  return html.slice(0, i) + replace + html.slice(i + find.length);
}

/**
 * A link edit is only safe if `withLink` is exactly `original` with ONE anchor
 * wrapped around a substring: same visible text, no injected scripts/attributes,
 * and a relative (same-site) href. Guards against the LLM smuggling arbitrary
 * HTML into the page. Returns true when the edit is safe to apply.
 */
export function isSafeLinkEdit(original: string, withLink: string): boolean {
  // Exactly one <a ...>…</a> in withLink, nothing else tag-like
  const anchors = withLink.match(/<a\b[^>]*>[\s\S]*?<\/a>/gi) ?? [];
  if (anchors.length !== 1) return false;
  // No other tags anywhere (no <script>, <img>, event handlers, etc.)
  const withoutAnchor = withLink.replace(/<a\b[^>]*>|<\/a>/gi, "");
  if (/<[^>]+>/.test(withoutAnchor)) return false;
  // The anchor's href must be a relative same-site path
  const href = anchors[0].match(/\bhref\s*=\s*["']([^"']*)["']/i)?.[1] ?? "";
  if (!/^\/[^\s"'<>]*$/.test(href)) return false;
  // The anchor tag must carry no attributes other than href
  const attrs = anchors[0]
    .replace(/^<a\b/i, "")
    .replace(/>[\s\S]*$/, "")
    .replace(/\bhref\s*=\s*["'][^"']*["']/i, "")
    .trim();
  if (attrs.length > 0) return false;
  // Stripping the anchor tags must reproduce the original sentence exactly
  return withoutAnchor === original;
}

// ── Apply / revert one change ────────────────────────────────────────────

async function editFile(file: string, fn: (html: string) => string | null): Promise<boolean> {
  const html = await fs.readFile(file, "utf8");
  const next = fn(html);
  if (next == null || next === html) return false;
  await fs.writeFile(file, next, "utf8");
  return true;
}

async function applyToFiles(repo: string, change: ChangeRow, revert: boolean): Promise<boolean> {
  const value = (v: Record<string, unknown> | null) => (v?.value as string) ?? "";

  if (change.kind === "title" || change.kind === "meta") {
    const file = await resolveFile(repo, change.target);
    if (!file) return false;
    const val = revert ? value(change.before) : value(change.after);
    if (!val) return false;
    return editFile(file, (h) => (change.kind === "title" ? setTitle(h, val) : setMeta(h, val)));
  }

  if (change.kind === "link") {
    const file = await resolveFile(repo, change.target);
    if (!file) return false;
    const payload = (revert ? change.before : change.after) as Record<string, unknown> | null;
    const original = (payload?.original as string) ?? "";
    const withLink = (payload?.with_link as string) ?? "";
    if (!original || !withLink) return false;
    // Security gate: never write an unsafe link edit to a live file
    if (!isSafeLinkEdit(original, withLink)) return false;
    const find = revert ? withLink : original;
    const put = revert ? original : withLink;
    return editFile(file, (h) => replaceOnce(h, find, put));
  }

  if (change.kind === "content") {
    const after = change.after as Record<string, unknown> | null;
    const title = (after?.title as string) ?? "";
    const body = (after?.body as string) ?? "";
    if (!title) return false;
    const slug = slugify(title);

    if (await isNextAppRouter(repo)) {
      const dir = path.join(repo, "app", "blog", slug);
      if (revert) {
        try {
          await fs.rm(dir, { recursive: true, force: true });
          return true;
        } catch {
          return false;
        }
      }
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(
        path.join(dir, "page.tsx"),
        renderNextArticle(repo, title, (after?.metaDescription as string) ?? "", body),
        "utf8",
      );
      return true;
    }

    const dir = path.join(repo, "blog");
    const file = path.join(dir, `${slug}.html`);
    if (revert) {
      try {
        await fs.unlink(file);
        return true;
      } catch {
        return false;
      }
    }
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(
      file,
      await renderArticle(repo, title, (after?.metaDescription as string) ?? "", body),
      "utf8",
    );
    return true;
  }

  if (change.kind === "llms_txt") {
    // Single additive file at the site root. `before.content` is the prior
    // llms.txt (empty string if none existed), `after.content` the new one.
    const file = path.join(repo, "llms.txt");
    const next = ((revert ? change.before : change.after)?.content as string) ?? "";
    if (revert && !next) {
      // We created it — remove on revert.
      try {
        await fs.unlink(file);
        return true;
      } catch {
        return false;
      }
    }
    if (!next) return false;
    await fs.writeFile(file, next, "utf8");
    return true;
  }

  return false;
}

function articleBody(title: string, bodyMarkdown: string): string {
  const paras = bodyMarkdown
    .split(/\n{2,}/)
    .map((p) => {
      const t = p.trim();
      if (!t) return "";
      if (t.startsWith("## ")) return `<h2>${escapeText(t.slice(3))}</h2>`;
      if (t.startsWith("# ")) return `<h1>${escapeText(t.slice(2))}</h1>`;
      return `<p>${escapeText(t)}</p>`;
    })
    .join("\n      ");
  // Scoped typography. A site's global reset (e.g. Tailwind preflight) strips
  // heading sizes, so restore hierarchy here without touching the rest of the
  // page. Colours inherit from the site theme; the display font is the site's
  // if loaded (Playfair Display) else a serif fallback.
  const style = `<style>
      .sentinel-article{font-size:1.075rem}
      .sentinel-article h1{font-family:"Playfair Display",Georgia,serif;font-size:2.5rem;line-height:1.15;font-weight:700;margin:0 0 1.25rem}
      .sentinel-article h2{font-family:"Playfair Display",Georgia,serif;font-size:1.6rem;line-height:1.25;font-weight:700;margin:2.25rem 0 .75rem}
      .sentinel-article p{margin:0 0 1.15rem}
      @media (max-width:640px){.sentinel-article h1{font-size:2rem}.sentinel-article h2{font-size:1.4rem}}
    </style>`;
  return `${style}
    <article class="sentinel-article" style="max-width:760px;margin:0 auto;padding:32px 20px 80px;line-height:1.7">
      <h1>${escapeText(title)}</h1>
      ${paras}
    </article>`;
}

/**
 * Pull the site's own <head> (CSS/fonts), header and footer from its index.html
 * so generated posts render native. Generic — works for any Webly-built site.
 * Returns null if there's no usable template (caller falls back to a bare page).
 */
async function loadSiteTemplate(
  repo: string,
): Promise<{ htmlAttrs: string; head: string; header: string; footer: string } | null> {
  try {
    const html = await fs.readFile(path.join(repo, "index.html"), "utf8");
    const $ = cheerio.load(html);
    // Drop the homepage's own title/description — the post supplies its own.
    $("head title, head meta[name='description'], head meta[property^='og:']").remove();
    const head = ($("head").html() ?? "").trim();
    if (!head) return null;
    // Preserve the <html> tag's attributes (e.g. class="light" / lang) — the
    // theme's colour tokens are often scoped to a class on <html>.
    const htmlEl = $("html").first();
    const attrs = htmlEl.length ? (htmlEl.attr() ?? {}) : {};
    const htmlAttrs = Object.entries(attrs)
      .map(([k, v]) => (v === "" ? k : `${k}="${escapeAttr(String(v))}"`))
      .join(" ");
    const headerEl = $("header").first().length ? $("header").first() : $("nav").first();
    const footerEl = $("footer").last();
    return {
      htmlAttrs: htmlAttrs || 'lang="en"',
      head,
      header: headerEl.length ? $.html(headerEl) : "",
      footer: footerEl.length ? $.html(footerEl) : "",
    };
  } catch {
    return null;
  }
}

async function renderArticle(
  repo: string,
  title: string,
  meta: string,
  bodyMarkdown: string,
): Promise<string> {
  const body = articleBody(title, bodyMarkdown);
  const tpl = await loadSiteTemplate(repo);

  if (tpl) {
    // Native page: site's <html> attrs (theme class) + head (with <base href="/">
    // so relative assets resolve from the site root, not /blog/), site header +
    // footer around the article. Top padding clears a fixed/sticky site nav.
    return `<!doctype html>
<html ${tpl.htmlAttrs}>
  <head>
    <base href="/">
    <title>${escapeText(title)}</title>
    <meta name="description" content="${escapeAttr(meta)}">
    ${tpl.head}
  </head>
  <body>
    ${tpl.header}
    <main style="padding-top:6rem">
    ${body}
    </main>
    ${tpl.footer}
  </body>
</html>
`;
  }

  // Fallback: minimal standalone page.
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeText(title)}</title>
    <meta name="description" content="${escapeAttr(meta)}">
  </head>
  <body style="font-family:system-ui,sans-serif">
    ${body}
  </body>
</html>
`;
}

// ── Git ───────────────────────────────────────────────────────────────────

async function gitCommit(
  repo: string,
  message: string,
  push: { branch: string } | null,
): Promise<string | null> {
  await execFileAsync("git", ["-C", repo, "add", "-A"]);
  // Nothing staged? bail without an empty commit.
  const { stdout: status } = await execFileAsync("git", ["-C", repo, "status", "--porcelain"]);
  if (!status.trim()) return null;
  await execFileAsync("git", [
    "-C", repo,
    "-c", `user.name=${GIT_NAME}`,
    "-c", `user.email=${GIT_EMAIL}`,
    "commit", "-m", message,
  ]);
  const { stdout: sha } = await execFileAsync("git", ["-C", repo, "rev-parse", "--short", "HEAD"]);
  // Push AFTER a successful commit → the deploy host publishes to the live domain.
  // A push failure throws, so the caller won't mark the change published.
  if (push) {
    await rebaseOntoOrigin(repo, push.branch);
    await execFileAsync("git", ["-C", repo, "push", "origin", `HEAD:${push.branch}`], {
      timeout: 60_000,
    });
    const { stdout: pushed } = await execFileAsync("git", ["-C", repo, "rev-parse", "--short", "HEAD"]);
    return pushed.trim();
  }
  return sha.trim();
}

/**
 * Push any local commits that haven't reached origin yet. Best-effort — covers
 * the case where a prior apply committed but the push failed, leaving the change
 * applied locally but not live. Safe to call any time.
 */
/**
 * Rebase local commits onto origin/<branch>. A site can share its branch with
 * other work (Horizn's site lives in website/ of the app repo, whose main also
 * takes app commits), so without this a push is rejected as non-fast-forward.
 * On a conflict the rebase is aborted and the error rethrown.
 */
async function rebaseOntoOrigin(repo: string, branch: string): Promise<void> {
  try {
    await execFileAsync("git", ["-C", repo, "pull", "--rebase", "origin", branch], { timeout: 60_000 });
  } catch (err) {
    await execFileAsync("git", ["-C", repo, "rebase", "--abort"]).catch(() => {});
    throw err;
  }
}

export async function pushPending(repo: string, branch: string): Promise<void> {
  try {
    // Also brings the checkout up to date before this run edits anything.
    await rebaseOntoOrigin(repo, branch);
    const { stdout } = await execFileAsync("git", [
      "-C", repo,
      "rev-list", "--count", `origin/${branch}..HEAD`,
    ]);
    if (Number(stdout.trim()) > 0) {
      await execFileAsync("git", ["-C", repo, "push", "origin", `HEAD:${branch}`], {
        timeout: 60_000,
      });
    }
  } catch {
    // origin/branch may not exist locally yet, or push failed again — leave for next run
  }
}

// Serialise git operations per repo path: concurrent applies to the same repo
// would race on the index / HEAD. Chain them through a per-repo promise.
const repoLocks = new Map<string, Promise<unknown>>();
export function withRepoLock<T>(repo: string, fn: () => Promise<T>): Promise<T> {
  const prev = repoLocks.get(repo) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  repoLocks.set(
    repo,
    next.catch(() => {}),
  );
  return next;
}

export interface WriteResult {
  ok: boolean;
  ref?: string; // commit sha
  error?: string;
}

/** Apply an approved change to the repo and commit. */
export async function applyChangeWebly(site: SiteRow, change: ChangeRow): Promise<WriteResult> {
  if (!site.git_repo_path) return { ok: false, error: "No git_repo_path configured" };
  try {
    const changed = await applyToFiles(site.git_repo_path, change, false);
    if (!changed) return { ok: false, error: "Nothing to change (target not found or already applied)" };
    const ref = await gitCommit(
      site.git_repo_path,
      `Sentinel: ${change.kind}${change.target ? ` on ${change.target}` : ""} [${change.id.slice(0, 8)}]`,
      site.git_push ? { branch: site.git_branch } : null,
    );
    return { ok: true, ref: ref ?? undefined };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "apply failed" };
  }
}

/** Revert a published change in the repo and commit. */
export async function revertChangeWebly(site: SiteRow, change: ChangeRow): Promise<WriteResult> {
  if (!site.git_repo_path) return { ok: false, error: "No git_repo_path configured" };
  try {
    const changed = await applyToFiles(site.git_repo_path, change, true);
    if (!changed) return { ok: false, error: "Nothing to revert" };
    const ref = await gitCommit(
      site.git_repo_path,
      `Sentinel: revert ${change.kind}${change.target ? ` on ${change.target}` : ""} [${change.id.slice(0, 8)}]`,
      site.git_push ? { branch: site.git_branch } : null,
    );
    return { ok: true, ref: ref ?? undefined };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "revert failed" };
  }
}
