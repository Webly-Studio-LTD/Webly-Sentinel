// The Webly write channel: applies approved changes to a git repo on disk by
// editing the HTML source and committing. Used for Webly-built static sites.
// Writes ONLY to site.git_repo_path — never to a live domain.

import { execFile } from "child_process";
import { promises as fs } from "fs";
import path from "path";
import { promisify } from "util";
import { removePost, writePost } from "./blog";
import type { ChangeRow, SiteRow } from "./console-db";

const execFileAsync = promisify(execFile);

export const GIT_NAME = "Sentinel";
// Must be a real Vercel team member's email, not a synthetic identity — Hobby-tier
// teams silently BLOCK any deploy whose git author isn't a recognised collaborator.
// See vault Infra-Decisions 2026-08-12/13.
export const GIT_EMAIL = "admin@web-ly.co.uk"; // Vercel owner since the 2026-10-12 account move

function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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

async function applyToFiles(
  repo: string,
  siteUrl: string,
  change: ChangeRow,
  revert: boolean,
): Promise<boolean> {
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
    return revert ? removePost(repo, siteUrl, change) : writePost(repo, siteUrl, change);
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

// ── Git ───────────────────────────────────────────────────────────────────

/**
 * Why Sentinel mustn't write to this site folder now, or null if it may (ALICE
 * audit N95). It writes only on the site's live branch with nothing else
 * uncommitted in the folder: otherwise its commit would sweep up someone's
 * unfinished edits, or land on a job's branch, and its push would put that work
 * on the live branch, where the morning deploy would take it live as GitHub's.
 */
async function writeRefusal(repo: string, branch: string): Promise<string | null> {
  const on = await execFileAsync("git", ["-C", repo, "symbolic-ref", "--quiet", "--short", "HEAD"]).then(
    (r) => r.stdout.trim(),
    () => "",
  );
  if (on !== branch) return `the site folder is on ${on || "no branch"}, not ${branch}`;
  const { stdout: status } = await execFileAsync("git", ["-C", repo, "status", "--porcelain", "--", "."]);
  if (status.trim()) return "the site folder has changes that aren't committed";
  return null;
}

/**
 * Commits on <branch> here that GitHub doesn't have and that Sentinel didn't
 * make. Sentinel pushes only its own: anyone else's work goes live through a
 * person's merge, not through a post. Author, not committer: a rebase keeps it.
 */
async function othersCommits(repo: string, branch: string): Promise<string[]> {
  const { stdout } = await execFileAsync("git", ["-C", repo, "log", "--format=%h %an <%ae>", `origin/${branch}..HEAD`]);
  return stdout.split("\n").filter(Boolean).filter((l) => !l.endsWith(` ${GIT_NAME} <${GIT_EMAIL}>`));
}

async function gitCommit(
  repo: string,
  message: string,
  push: { branch: string } | null,
): Promise<string | null> {
  // Only this site folder: it's all Sentinel wrote, and writeRefusal found it clean.
  await execFileAsync("git", ["-C", repo, "add", "-A", "--", "."]);
  // Nothing staged? bail without an empty commit.
  const { stdout: status } = await execFileAsync("git", ["-C", repo, "status", "--porcelain", "--", "."]);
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
    const others = await othersCommits(repo, push.branch);
    if (others.length) throw new Error(`not pushed: the site folder has commits that aren't Sentinel's (${others.join(", ")})`);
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
    // Never from another branch: that would put a job's branch live (ALICE audit N95).
    if (await writeRefusal(repo, branch)) return;
    // Also brings the checkout up to date before this run edits anything.
    await rebaseOntoOrigin(repo, branch);
    const { stdout } = await execFileAsync("git", [
      "-C", repo,
      "rev-list", "--count", `origin/${branch}..HEAD`,
    ]);
    if (Number(stdout.trim()) > 0 && !(await othersCommits(repo, branch)).length) {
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
    const refused = await writeRefusal(site.git_repo_path, site.git_branch);
    if (refused) return { ok: false, error: refused };
    const changed = await applyToFiles(site.git_repo_path, site.url, change, false);
    if (!changed) return { ok: false, error: "Nothing to change (target not found or already applied)" };
    const ref = await gitCommit(
      site.git_repo_path,
      `Sentinel: ${change.kind}${change.target ? ` on ${change.target}` : ""} [${change.id.slice(0, 8)}]`,
      site.git_push ? { branch: site.git_branch } : null,
    );
    return { ok: true, ref: ref ?? undefined };
  } catch (err) {
    const timedOut = (err as { killed?: boolean }).killed ? " (timed out)" : "";
    return { ok: false, error: err instanceof Error ? `${err.message.trim()}${timedOut}` : "apply failed" };
  }
}

/** Revert a published change in the repo and commit. */
export async function revertChangeWebly(site: SiteRow, change: ChangeRow): Promise<WriteResult> {
  if (!site.git_repo_path) return { ok: false, error: "No git_repo_path configured" };
  try {
    const refused = await writeRefusal(site.git_repo_path, site.git_branch);
    if (refused) return { ok: false, error: refused };
    const changed = await applyToFiles(site.git_repo_path, site.url, change, true);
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
