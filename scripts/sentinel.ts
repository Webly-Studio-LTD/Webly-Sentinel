// Sentinel's single entry point for Jarvis. Run it through scripts/sentinel.sh,
// which loads the environment.
//
//   sentinel.sh health [--json]               read-only; exits 1 if anything needs attention
//   sentinel.sh seo <site>                    read-only; how a site is doing
//   sentinel.sh history <site>                read-only; recent drafts and changes
//   sentinel.sh retry <site>                  pushes approved changes that failed to publish
//   sentinel.sh teardown <domain>             read-only; prints the report, saves nothing
//   sentinel.sh write <site> [--n=3]          shows what would be written
//   sentinel.sh write <site> [--n=3] --publish   writes, fact-checks and publishes
//   sentinel.sh factcheck <site> <file.md>    read-only; first line is the title
//   sentinel.sh job <content|keywords|recheck|performance> [--live]
//
// Scheduled `job content` is a dry run without --live. It posts the same way the
// Vercel cron does, so turning on --live before that cron is off doubles the posts.

import { readFile } from "fs/promises";
import { applyApprovedWebly } from "../lib/apply";
import { runContentForSite, nextKeyword } from "../lib/blog-scheduler";
import {
  getBrand,
  getSettings,
  latestPerformance,
  listAllSiteRows,
  listChanges,
  listScheduledContentSites,
  listSiteDrafts,
  listTasks,
  recentChangeCount,
  type SiteRow,
} from "../lib/console-db";
import { fetchSearchSummary, leadSentence } from "../lib/gsc-summary";
import { factCheckArticle } from "../lib/fact-check";
import { checkHealth, checkSite, healthText } from "../lib/health";
import { refreshKeywords } from "../lib/keyword-scan";
import { refreshPerformance } from "../lib/perf-service";
import { recheckTasks } from "../lib/task-service";
import { runTeardown } from "../lib/teardown";

/** The most posts one site can take in an hour before the kill switch pauses it. */
const HOURLY_POST_LIMIT = 3;

/** Top a site up before it runs dry; `job content` only re-scans once it's at zero. */
const MIN_UNUSED_KEYWORDS = 5;

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

async function findSite(name: string): Promise<SiteRow> {
  const sites = await listAllSiteRows();
  const q = squash(name);
  const hits = sites.filter((s) => squash(s.url).includes(q));
  if (hits.length !== 1) {
    throw new Error(`"${name}" matched ${hits.length} sites. Sites: ${sites.map((s) => s.url).join(", ")}`);
  }
  return hits[0];
}

async function health(json: boolean): Promise<number> {
  const report = await checkHealth();
  console.log(json ? JSON.stringify(report, null, 2) : healthText(report));
  return report.ok ? 0 : 1;
}

async function seo(name: string): Promise<number> {
  const site = await findSite(name);
  const status = await checkSite(site);
  const perf = await latestPerformance(site.id).catch(() => null);
  const openTasks = (await listTasks(site.id).catch(() => [])).filter((t) => t.status === "open");
  let search: Record<string, unknown>;
  try {
    const s = await fetchSearchSummary(site.property_string ?? site.url);
    search = { lead: leadSentence(s.totals, s.prevTotals), totals: s.totals, previous: s.prevTotals, topQueries: s.topQueries };
  } catch (e) {
    search = { unavailable: e instanceof Error ? e.message : "search data unavailable" };
  }
  console.log(
    JSON.stringify(
      {
        site: site.url,
        status,
        search,
        pageSpeed: perf && { seo: perf.seo, performance: perf.performance, checkedAt: perf.created_at },
        openTasks: openTasks.map((t) => t.title),
      },
      null,
      2,
    ),
  );
  return 0;
}

/** What's actually in the database for a site, newest first. Read-only. */
async function history(name: string): Promise<number> {
  const site = await findSite(name);
  const [brand, drafts, changes] = await Promise.all([getBrand(site.id), listSiteDrafts(site.id), listChanges(site.id)]);
  const settings = await getSettings(site.id);
  const used = new Set(drafts.map((d) => d.target_keyword.trim().toLowerCase()));
  const keywords = brand?.focus_keywords ?? [];
  console.log(
    JSON.stringify(
      {
        site: site.url,
        channel: site.write_channel,
        schedule: site.content_schedule,
        masterLock: settings.master_lock,
        autoPaused: settings.auto_paused,
        keywords: { total: keywords.length, unused: keywords.filter((k) => !used.has(k.trim().toLowerCase())).length },
        recentDrafts: drafts.slice(0, 8).map((d) => ({ at: d.created_at, status: d.status, keyword: d.target_keyword, title: d.title })),
        recentChanges: changes
          .slice(0, 8)
          .map((c) => ({ at: c.created_at, kind: c.kind, status: c.status, publishedAt: c.published_at, source: c.source })),
      },
      null,
      2,
    ),
  );
  return 0;
}

async function factcheck(name: string, file: string): Promise<number> {
  const site = await findSite(name);
  const [title, ...rest] = (await readFile(file, "utf8")).trim().split("\n");
  const r = await factCheckArticle(site, { title: title.replace(/^#\s*/, ""), body: rest.join("\n").trim() });
  console.log(JSON.stringify(r, null, 2));
  return r.ok ? 0 : 1;
}

/** Clears posts stuck on "approved". A retry only recommits the same post, so it can't double up. */
async function retry(name: string): Promise<number> {
  const { applied, results } = await applyApprovedWebly(await findSite(name));
  console.log(JSON.stringify({ applied, results }, null, 2));
  return results.every((r) => r.ok) ? 0 : 1;
}

async function unusedKeywords(siteId: string): Promise<number> {
  const [brand, drafts] = await Promise.all([getBrand(siteId), listSiteDrafts(siteId)]);
  const used = new Set(drafts.map((d) => d.target_keyword.trim().toLowerCase()));
  return (brand?.focus_keywords ?? []).filter((k) => !used.has(k.trim().toLowerCase())).length;
}

async function write(name: string, n: number, publish: boolean): Promise<number> {
  if (!Number.isInteger(n) || n < 1) throw new Error("--n must be a whole number of posts");
  const site = await findSite(name);
  const settings = await getSettings(site.id);
  const auto = !settings.master_lock && !settings.auto_paused;
  const room = HOURLY_POST_LIMIT - (await recentChangeCount(site.id));
  const keyword = await nextKeyword(site.id);

  if (auto && n > room) {
    console.log(`${site.url}: only ${Math.max(room, 0)} more post(s) this hour; more would trip the auto-pause.`);
    return 1;
  }
  if (!publish) {
    const mode = auto ? "publish straight after passing the fact-check" : "wait in the approvals queue";
    console.log(`${site.url}: would write ${n} post(s), next keyword "${keyword ?? "none, would re-scan first"}". They'd ${mode}. Nothing done; add --publish to run.`);
    return 0;
  }

  let failed = false;
  for (let i = 0; i < n; i++) {
    // Every run of this command is fact-checked, however few posts it writes.
    const r = await runContentForSite(site, { factCheck: true });
    console.log(JSON.stringify(r));
    if (r.status !== "published" && r.status !== "queued") failed = true;
    if (r.status === "skipped" || r.status === "failed") break;
  }
  return failed ? 1 : 0;
}

async function job(name: string, live: boolean): Promise<number> {
  const results: unknown[] = [];
  let failed = false;
  if (name === "content") {
    const cadences: ("daily" | "weekly")[] = new Date().getUTCDay() === 1 ? ["daily", "weekly"] : ["daily"];
    for (const cadence of cadences) {
      for (const site of await listScheduledContentSites(cadence)) {
        if (!live) {
          results.push({ site: site.url, wouldWrite: (await nextKeyword(site.id)) ?? "(re-scan for keywords first)" });
          continue;
        }
        const r = await runContentForSite(site).catch((e: Error) => ({ site: site.url, status: "failed" as const, reason: e.message }));
        if (r.status === "failed" || r.status === "skipped") failed = true;
        results.push(r);
      }
    }
  } else if (name === "keywords") {
    const sites = [...(await listScheduledContentSites("daily")), ...(await listScheduledContentSites("weekly"))];
    for (const site of sites) {
      const unused = await unusedKeywords(site.id);
      if (unused >= MIN_UNUSED_KEYWORDS || !live) {
        results.push({ site: site.url, unused, wouldScan: unused < MIN_UNUSED_KEYWORDS });
        continue;
      }
      try {
        const r = await refreshKeywords(site);
        if (!r.added.length) failed = true;
        results.push({ unused, ...r });
      } catch (e) {
        failed = true;
        results.push({ site: site.url, unused, error: e instanceof Error ? e.message : "keyword scan failed" });
      }
    }
  } else if (name === "recheck" || name === "performance") {
    for (const site of await listAllSiteRows()) {
      if (!live) {
        results.push({ site: site.url, wouldRun: name });
        continue;
      }
      try {
        results.push(
          name === "recheck"
            ? { site: site.url, ...(await recheckTasks(site.id, site.url)) }
            : { site: site.url, ok: Boolean(await refreshPerformance(site.id, site.url, "mobile")) },
        );
      } catch (e) {
        failed = true;
        results.push({ site: site.url, error: e instanceof Error ? e.message : "failed" });
      }
    }
  } else {
    throw new Error("job must be content, keywords, recheck or performance");
  }
  console.log(JSON.stringify({ job: name, live, results }, null, 2));
  return failed ? 1 : 0;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  const flags = args.filter((a) => a.startsWith("--"));
  const [cmd, target, file] = args.filter((a) => !a.startsWith("--"));
  const has = (f: string) => flags.includes(f);

  if (cmd === "health") return health(has("--json"));
  if (cmd === "seo" && target) return seo(target);
  if (cmd === "history" && target) return history(target);
  if (cmd === "retry" && target) return retry(target);
  if (cmd === "teardown" && target) {
    console.log(JSON.stringify(await runTeardown(target), null, 2));
    return 0;
  }
  if (cmd === "write" && target) {
    const n = Number(flags.find((f) => f.startsWith("--n="))?.slice(4) ?? 1);
    return write(target, n, has("--publish"));
  }
  if (cmd === "factcheck" && target && file) return factcheck(target, file);
  if (cmd === "job" && target) return job(target, has("--live"));
  console.error("Usage: sentinel.sh health|seo <site>|history <site>|retry <site>|factcheck <site> <file>|teardown <domain>|write <site> [--n=3] [--publish]|job <name> [--live]");
  return 2;
}

main().then(
  (code) => process.exit(code),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(2);
  },
);
