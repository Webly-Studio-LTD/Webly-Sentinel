// Is Sentinel actually working? Judges by results (did a post go out, is it live,
// is there anything left to write about) rather than by whether a job ran, so it
// covers Vercel, the cloud routines and the Mac job from one place. Read-only.

import { execFile } from "child_process";
import { promises as fs } from "fs";
import path from "path";
import { promisify } from "util";
import { changeSlug, resolveOrigin } from "./blog";
import { nextKeyword } from "./blog-scheduler";
import { getSettings, listAllSiteRows, listChanges, type ChangeRow, type SiteRow } from "./console-db";

const execFileAsync = promisify(execFile);

// mon_wed_fri: the longest gap is Friday to Monday, so 3 days means a missed post.
const MAX_QUIET_DAYS = { daily: 2, weekly: 8, mon_wed_fri: 3 };
const MAX_RULES_AGE_DAYS = 7;
const OPEN_CHANGE_CAP = 10;
const DAY = 86_400_000;
/** Long enough for a post pushed before the 08:15 publish to have been deployed. */
const DEPLOY_GRACE_MS = 3 * 3_600_000;

export interface SiteHealth {
  url: string;
  schedule: SiteRow["content_schedule"];
  lastPublishedAt: string | null;
  daysSincePublish: number | null;
  hasKeywordLeft: boolean;
  pending: number;
  approvedNotPublished: number;
  lastPostLive: boolean | null;
  problems: string[];
}

export interface HealthReport {
  ok: boolean;
  checkedAt: string;
  sites: SiteHealth[];
  /** Problems that aren't tied to one site. */
  problems: string[];
}

const daysAgo = (iso: string, now: number) => Math.floor((now - new Date(iso).getTime()) / DAY);

async function postIsLive(site: SiteRow, change: ChangeRow): Promise<boolean> {
  const origin = await resolveOrigin(site.url);
  const slug = changeSlug(change);
  for (const url of [`${origin}/blog/${slug}`, `${origin}/blog/${slug}.html`]) {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15_000) }).catch(() => null);
    if (res?.ok) return true;
  }
  return false;
}

export async function checkSite(site: SiteRow, now = Date.now()): Promise<SiteHealth> {
  const problems: string[] = [];
  const changes = await listChanges(site.id);
  const settings = await getSettings(site.id);
  const published = changes
    .filter((c) => c.kind === "content" && c.status === "published" && c.published_at)
    .sort((a, b) => b.published_at!.localeCompare(a.published_at!));
  const last = published[0] ?? null;
  const days = last ? daysAgo(last.published_at!, now) : null;
  const pending = changes.filter((c) => c.status === "pending").length;
  const approved = changes.filter((c) => c.status === "approved");
  const hasKeywordLeft = (await nextKeyword(site.id)) !== null;

  if (site.content_schedule !== "off") {
    if (days === null) problems.push("nothing has ever been published");
    else if (days >= MAX_QUIET_DAYS[site.content_schedule]) problems.push(`no post for ${days} days`);
    if (!hasKeywordLeft) problems.push("out of keywords");
    if (settings.auto_paused) problems.push("auto-publishing has paused itself");
  }
  const stuck = approved.filter((c) => c.approved_at && now - new Date(c.approved_at).getTime() > DAY);
  if (stuck.length) problems.push(`${stuck.length} approved but not published after a day`);
  if (pending + approved.length >= OPEN_CHANGE_CAP) problems.push("open change cap reached, so new posts are being skipped");

  if (site.write_channel === "webly_git") {
    const repoOk = site.git_repo_path && (await fs.access(site.git_repo_path).then(() => true, () => false));
    if (!repoOk) problems.push(`site folder not found: ${site.git_repo_path ?? "(none set)"}`);
  }

  // The Mac deploys the site folders once a day (08:15), so a post ALICE pushed
  // this morning isn't on the live site yet. Whether posts go live is judged by the
  // newest one old enough to have been through a deploy.
  const deployed = published.find((c) => now - new Date(c.published_at!).getTime() > DEPLOY_GRACE_MS) ?? null;
  const lastPostLive = deployed ? await postIsLive(site, deployed).catch(() => false) : null;
  if (lastPostLive === false && site.content_schedule !== "off") problems.push("latest post isn't loading on the live site");

  return {
    url: site.url,
    schedule: site.content_schedule,
    lastPublishedAt: last?.published_at ?? null,
    daysSincePublish: days,
    hasKeywordLeft,
    pending,
    approvedNotPublished: approved.length,
    lastPostLive,
    problems,
  };
}

/** When the rules routine last updated its cursor: GitHub first, as the local copy can lag. */
async function rulesUpdatedAt(root: string): Promise<string | null> {
  let raw: string | null = null;
  try {
    const { stdout } = await execFileAsync(
      "gh",
      ["api", "repos/Webly-Studio-LTD/Webly-Sentinel/contents/seo-intel/state.json", "-H", "Accept: application/vnd.github.raw"],
      { timeout: 20_000 },
    );
    raw = stdout;
  } catch {
    raw = await fs.readFile(path.join(root, "seo-intel/state.json"), "utf8").catch(() => null);
  }
  if (!raw) return null;
  const dates = Object.values(JSON.parse(raw) as Record<string, string | null>).filter(Boolean) as string[];
  return dates.sort().pop() ?? null;
}

export async function checkHealth(root = process.cwd()): Promise<HealthReport> {
  const now = Date.now();
  const rows = await listAllSiteRows();
  const results = await Promise.allSettled(rows.map((s) => checkSite(s, now)));
  const problems: string[] = [];
  const sites: SiteHealth[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") sites.push(r.value);
    else problems.push(`${rows[i].url}: health check failed: ${r.reason instanceof Error ? r.reason.message : r.reason}`);
  });

  const rules = await rulesUpdatedAt(root).catch(() => null);
  if (!rules) problems.push("couldn't tell when the SEO rules were last updated");
  else if (daysAgo(rules, now) > MAX_RULES_AGE_DAYS) problems.push(`SEO rules last updated ${rules}`);

  return {
    ok: problems.length === 0 && sites.every((s) => s.problems.length === 0),
    checkedAt: new Date(now).toISOString(),
    sites,
    problems,
  };
}

export function healthText(r: HealthReport): string {
  if (r.ok) return "Sentinel: all good.";
  const lines = r.sites.filter((s) => s.problems.length).map((s) => `${s.url}: ${s.problems.join("; ")}`);
  return ["Sentinel needs a look:", ...lines, ...r.problems].join("\n");
}
