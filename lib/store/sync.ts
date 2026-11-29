// Keeps Sentinel's data folder (./file-db.ts) in step with its private GitHub
// repo: pulled before a command reads it, committed and pushed after a command
// changed it. GitHub is the copy that matters; the folder on this Mac is a
// working copy, so a lost Mac loses at most the run in progress.

import { execFile } from "child_process";
import { existsSync } from "fs";
import path from "path";
import { promisify } from "util";
import { dataDir } from "./file-db";
import { GIT_EMAIL, GIT_NAME } from "../webly-channel";

const run = promisify(execFile);

// Sentinel's own author on every call, as its commits to the sites have: this
// Mac's account has no git identity, and a pull that rebases needs one too.
async function git(dir: string, args: string[], timeout = 60_000) {
  const who = ["-c", `user.name=${GIT_NAME}`, "-c", `user.email=${GIT_EMAIL}`];
  const { stdout } = await run("git", ["-C", dir, ...who, ...args], { timeout });
  return stdout.trim();
}

const isRepo = (dir: string) => existsSync(path.join(dir, ".git"));

/** Fetch the latest data. A folder that isn't a git repo is used as it is (tests, a fresh copy). */
export async function pullData(dir = dataDir()): Promise<void> {
  if (!isRepo(dir)) return;
  // Anything left uncommitted by a run that was stopped is kept, not thrown away.
  await commitData("Sentinel: changes left by an earlier run", dir);
  await pullRebase(dir);
}

/**
 * Pull, putting this Mac's commits on top. If they clash, the rebase is undone
 * (as webly-channel does for the sites) so the folder is never left half-way
 * with conflict markers for the next run to commit; it says what clashed.
 */
async function pullRebase(dir: string): Promise<void> {
  try {
    await git(dir, ["pull", "--rebase", "--quiet"]);
  } catch (e) {
    await git(dir, ["rebase", "--abort"]).catch(() => {});
    const clash = await git(dir, ["diff", "--name-only", "HEAD", "@{u}"]).catch(() => "");
    throw new Error(`the data on GitHub and on this Mac both changed and couldn't be put together${clash ? ` (${clash.split("\n").join(", ")})` : ""}; a person needs to sort it out in ${dir}: ${e instanceof Error ? e.message.split("\n")[0] : e}`);
  }
}

/** Commit whatever changed. Returns true when there was something to commit. */
async function commitData(message: string, dir: string): Promise<boolean> {
  if (!(await git(dir, ["status", "--porcelain"]))) return false;
  await git(dir, ["add", "-A"]);
  await git(dir, ["commit", "--quiet", "-m", message]);
  return true;
}

/** Commit and push what this command changed. A push that fails is retried once after a pull. */
export async function pushData(message: string, dir = dataDir()): Promise<boolean> {
  if (!isRepo(dir)) return false;
  await commitData(message, dir);
  const ahead = await git(dir, ["rev-list", "--count", "@{u}..HEAD"]).catch(() => "1");
  if (ahead === "0") return false;
  try {
    await git(dir, ["push", "--quiet"]);
  } catch {
    await pullRebase(dir);
    await git(dir, ["push", "--quiet"]);
  }
  return true;
}
