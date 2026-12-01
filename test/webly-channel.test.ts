// Sentinel writes and pushes a site's posts only from its live branch, and pushes
// only its own commits (ALICE audit N95): otherwise a job's branch or someone's
// unfinished work would reach GitHub's live branch, and the morning deploy would
// then take it live as "GitHub's". Throwaway repos only. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { applyChangeWebly, pushPending, revertChangeWebly, GIT_EMAIL, GIT_NAME } from "../lib/webly-channel";
import type { ChangeRow, SiteRow } from "../lib/console-db";

const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, stdio: "pipe" }).toString().trim();

// A site repo on GitHub (a bare repo here) and the Mac's folder for it, on main and level.
function site() {
  const root = mkdtempSync(path.join(tmpdir(), "sentinel-channel-"));
  const remote = path.join(root, "remote.git");
  git(root, "init", "--bare", "--quiet", "-b", "main", remote);
  const dir = path.join(root, "site");
  git(root, "clone", "--quiet", remote, dir);
  git(dir, "config", "user.email", "worker@example.com");
  git(dir, "config", "user.name", "A worker");
  writeFileSync(path.join(dir, "index.html"), "<title>Home</title>\n");
  git(dir, "add", "-A");
  git(dir, "commit", "--quiet", "-m", "start");
  git(dir, "push", "--quiet", "-u", "origin", "main");
  return { remote, dir };
}
const onGitHub = (remote: string) => git(remote, "rev-parse", "main");
const commitAs = (dir: string, who: [string, string] | null, file: string, text: string) => {
  writeFileSync(path.join(dir, file), text);
  git(dir, "add", "-A");
  git(dir, ...(who ? ["-c", `user.name=${who[0]}`, "-c", `user.email=${who[1]}`] : []), "commit", "--quiet", "-m", `edit ${file}`);
};
const siteRow = (dir: string) => ({ id: "s1", url: "example.com", git_repo_path: dir, git_branch: "main", git_push: true }) as unknown as SiteRow;
const change = { id: "c1234567-0000", kind: "title", target: "/", before: { value: "Home" }, after: { value: "New home" } } as unknown as ChangeRow;

test("Sentinel's own unpushed commit on the live branch is pushed, as before", async () => {
  const { remote, dir } = site();
  commitAs(dir, [GIT_NAME, GIT_EMAIL], "post.html", "a post\n");
  await pushPending(dir, "main");
  assert.equal(onGitHub(remote), git(dir, "rev-parse", "HEAD"));
});

test("a job's branch is never pushed to the live branch", async () => {
  const { remote, dir } = site();
  const before = onGitHub(remote);
  git(dir, "checkout", "--quiet", "-b", "sentinel/refresh-feature-list");
  commitAs(dir, null, "feature.html", "unreviewed\n");
  await pushPending(dir, "main");
  assert.equal(onGitHub(remote), before);
});

test("someone else's unpushed commit on main isn't pushed, even alongside Sentinel's", async () => {
  const { remote, dir } = site();
  const before = onGitHub(remote);
  commitAs(dir, null, "feature.html", "unmerged work\n");
  commitAs(dir, [GIT_NAME, GIT_EMAIL], "post.html", "a post\n");
  await pushPending(dir, "main");
  assert.equal(onGitHub(remote), before);
});

test("an approved change isn't written into a folder on another branch, or one with uncommitted work", async () => {
  const { remote, dir } = site();
  const before = onGitHub(remote);
  git(dir, "checkout", "--quiet", "-b", "job-branch");
  assert.deepEqual(await applyChangeWebly(siteRow(dir), change), { ok: false, error: "the site folder is on job-branch, not main" });
  assert.deepEqual(await revertChangeWebly(siteRow(dir), change), { ok: false, error: "the site folder is on job-branch, not main" });
  git(dir, "checkout", "--quiet", "main");
  writeFileSync(path.join(dir, "draft.html"), "half done\n");
  assert.deepEqual(await applyChangeWebly(siteRow(dir), change), { ok: false, error: "the site folder has changes that aren't committed" });
  assert.equal(git(dir, "log", "--format=%s", "-1"), "start", "nothing committed");
  assert.equal(onGitHub(remote), before, "nothing pushed");
});

test("a change written on the live branch is committed by Sentinel and pushed, but not over someone else's commit", async () => {
  const { remote, dir } = site();
  const r = await applyChangeWebly(siteRow(dir), change);
  assert.equal(r.ok, true, r.error);
  assert.equal(git(dir, "log", "--format=%an <%ae>", "-1"), `${GIT_NAME} <${GIT_EMAIL}>`);
  assert.equal(onGitHub(remote), git(dir, "rev-parse", "HEAD"));
  // Now a worker's unpushed commit sits under the next change: Sentinel commits but doesn't push it.
  const pushed = onGitHub(remote);
  commitAs(dir, null, "feature.html", "unmerged work\n");
  const next = await applyChangeWebly(siteRow(dir), { ...change, id: "c7654321-0000", after: { value: "Newer home" } } as unknown as ChangeRow);
  assert.equal(next.ok, false);
  assert.match(next.error ?? "", /not pushed: the site folder has commits that aren't Sentinel's \([0-9a-f]+ A worker <worker@example.com>\)/);
  assert.equal(onGitHub(remote), pushed);
});
