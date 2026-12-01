// The 08:15 publish deploys a site folder only when it is on its live branch,
// level with GitHub, with nothing uncommitted (ALICE audit N95). These drive the
// script's --dry-run mode on throwaway repos: it fetches and checks exactly as
// the real run does, but never calls Vercel. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const SCRIPT = path.join(__dirname, "..", "scripts", "auto-approve.sh");
const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, stdio: "pipe" }).toString().trim();

// A site repo on GitHub (a bare repo here) and the Mac's folder for it, on main and level.
function site() {
  const root = mkdtempSync(path.join(tmpdir(), "sentinel-deploy-"));
  const remote = path.join(root, "remote.git");
  git(root, "init", "--bare", "--quiet", "-b", "main", remote);
  const dir = path.join(root, "site");
  git(root, "clone", "--quiet", remote, dir);
  git(dir, "config", "user.email", "test@example.com");
  git(dir, "config", "user.name", "Test");
  writeFileSync(path.join(dir, ".gitignore"), ".vercel\n");
  writeFileSync(path.join(dir, "index.html"), "<h1>live</h1>\n");
  git(dir, "add", "-A");
  git(dir, "commit", "--quiet", "-m", "start");
  git(dir, "push", "--quiet", "-u", "origin", "main");
  return { root, remote, dir };
}

const dryRun = (dir: string, branch = "main") => {
  const r = spawnSync("/bin/bash", [SCRIPT, "--dry-run", dir, branch], { encoding: "utf8" });
  return { code: r.status, out: `${r.stdout}${r.stderr}`.trim() };
};

test("a folder on its live branch, level with GitHub and clean, is deployed", () => {
  const { dir } = site();
  const r = dryRun(dir);
  assert.equal(r.code, 0);
  assert.match(r.out, /would deploy [0-9a-f]{7}$/);
  assert.doesNotMatch(r.out, /FAILED/);
});

test("a folder left on a job's branch isn't deployed, and the FAILED line says which branch", () => {
  const { dir } = site();
  git(dir, "checkout", "--quiet", "-b", "sentinel/refresh-feature-list");
  const r = dryRun(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /^FAILED .* not deployed: the folder is on sentinel\/refresh-feature-list, not main$/);
});

test("a folder with no branch checked out isn't deployed", () => {
  const { dir } = site();
  git(dir, "checkout", "--quiet", "--detach");
  const r = dryRun(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /^FAILED .* the folder is on no branch, not main$/);
});

test("commits on main that GitHub doesn't have aren't deployed", () => {
  const { dir } = site();
  writeFileSync(path.join(dir, "index.html"), "<h1>unmerged</h1>\n");
  git(dir, "commit", "--quiet", "-am", "not pushed");
  const r = dryRun(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /^FAILED .* not deployed: its main \([0-9a-f]{7}\) isn't the same as GitHub's \([0-9a-f]{7}\)$/);
});

test("a folder behind GitHub isn't deployed either: the fetch finds the newer main", () => {
  const { root, remote, dir } = site();
  const other = path.join(root, "other");
  git(root, "clone", "--quiet", remote, other);
  git(other, "config", "user.email", "test@example.com");
  git(other, "config", "user.name", "Test");
  writeFileSync(path.join(other, "index.html"), "<h1>newer</h1>\n");
  git(other, "commit", "--quiet", "-am", "newer on GitHub");
  git(other, "push", "--quiet", "origin", "main");
  const r = dryRun(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /isn't the same as GitHub's/);
});

test("uncommitted edits or new files in the folder stop the deploy", () => {
  const { dir } = site();
  writeFileSync(path.join(dir, "index.html"), "<h1>edited</h1>\n");
  assert.match(dryRun(dir).out, /^FAILED .* not deployed: it has changes that aren't committed$/);
  git(dir, "checkout", "--quiet", "--", "index.html");
  writeFileSync(path.join(dir, "draft.html"), "new\n");
  const r = dryRun(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /changes that aren't committed/);
});

test("only the deployed folder has to be clean, and ignored files don't count", () => {
  const { dir } = site();
  mkdirSync(path.join(dir, "website"));
  writeFileSync(path.join(dir, "website", "index.html"), "site\n");
  git(dir, "add", "-A");
  git(dir, "commit", "--quiet", "-m", "website folder");
  git(dir, "push", "--quiet", "origin", "main");
  writeFileSync(path.join(dir, "app-work-in-progress.ts"), "elsewhere in the repo\n");
  mkdirSync(path.join(dir, "website", ".vercel"));
  writeFileSync(path.join(dir, "website", ".vercel", "project.json"), "{}\n");
  const r = dryRun(path.join(dir, "website"));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /would deploy/);
});

test("a folder already deployed at this tree is left alone", () => {
  const { dir } = site();
  mkdirSync(path.join(dir, ".vercel"));
  writeFileSync(path.join(dir, ".vercel", "last-deployed-tree"), `${git(dir, "rev-parse", "HEAD:./")}\n`);
  const r = dryRun(dir);
  assert.equal(r.code, 0);
  assert.match(r.out, /already deployed at [0-9a-f]{7}$/);
});

test("if GitHub can't be reached to check, nothing is deployed", () => {
  const { dir } = site();
  git(dir, "remote", "set-url", "origin", path.join(dir, "..", "gone.git"));
  const r = dryRun(dir);
  assert.equal(r.code, 1);
  assert.match(r.out, /FAILED .* not deployed: couldn't fetch main from GitHub to check it's the same/);
});

test("the live branch is whichever the site is set to, not always main", () => {
  const { dir } = site();
  git(dir, "checkout", "--quiet", "-b", "production");
  git(dir, "push", "--quiet", "-u", "origin", "production");
  assert.match(dryRun(dir, "production").out, /would deploy/);
  assert.match(dryRun(dir, "main").out, /FAILED .* on production, not main/);
});
