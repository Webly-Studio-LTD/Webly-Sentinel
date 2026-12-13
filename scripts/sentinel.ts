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
//   sentinel.sh job <content|keywords|recheck|performance|write|publish|draft-status> [--live]
//   sentinel.sh add-site <url> <folder> [--schedule=mon_wed_fri] [--keywords="a|b"] [--live]
//                                             adds a site that writes to <folder> (see addSiteCmd)
//   sentinel.sh save-post <site> <post.json> --on=YYYY-MM-DD [--live]
//                                             saves a written post to go out that day (lib/saved-posts.ts)
//
// Sentinel's data is files in a private GitHub repo (lib/store), not Supabase.
// Every command pulls it first and pushes whatever it changed when it ends.
//
// `job publish --live` approves and pushes the pending posts of every site with
// auto-approve on, and retries any approved post that didn't push. It replaced
// scripts/auto-approve.mjs, which needed a local dev server and the database.
//
// Scheduled `job content` is a dry run without --live. It posts the same way the
// Vercel cron does, so turning on --live before that cron is off doubles the posts.
//
// `job draft-status --live` is a one-off: drafts whose post went out before
// 12 Dec 2026 still say "queued" (the step before publishing), because nothing
// marked them "published". It marks them; without --live it only counts them.
//
// `job write --live` is ALICE's daily writing: one fact-checked post for each site
// that's due, and none for a site that already has a draft from today (UTC), so a
// re-run or a late catch-up never doubles a day's post. It is now the only writer:
// the Vercel content cron is gone from vercel.json and the cloud routine is paused
// (either would write without the fact-check or this check). It prints plain lines,
// one per site, for her morning text; "FAILED" marks a site that needs a person.

import { execFileSync } from "child_process";
import { readFile } from "fs/promises";
import { applyApprovedWebly } from "../lib/apply";
import { handleChangeAction } from "../lib/change-actions";
import { pullData, pushData } from "../lib/store/sync";
import { runContentForSite, nextKeyword } from "../lib/blog-scheduler";
import {
  CADENCES,
  cadencesDue,
  type ContentSchedule,
  getBrand,
  getSettings,
  latestPerformance,
  listAllSiteRows,
  listChanges,
  listScheduledContentSites,
  listSiteDrafts,
  listTasks,
  recentChangeCount,
  updateDraft,
  type SiteRow,
} from "../lib/console-db";
import { fetchSearchSummary, leadSentence } from "../lib/gsc-summary";
import { factCheckArticle } from "../lib/fact-check";
import { checkHealth, checkSite, healthText } from "../lib/health";
import { refreshKeywords } from "../lib/keyword-scan";
import { refreshPerformance } from "../lib/perf-service";
import { recheckTasks } from "../lib/task-service";
import { runTeardown } from "../lib/teardown";
import { addSite, sitePosts } from "./seed-store";
import { listSavedPosts, savedPostDue, savePost } from "../lib/saved-posts";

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

const hostOf = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");

/** No new site is started after this long, so the run ends with its own report, not ALICE's time limit. */
const WRITE_DEADLINE_MS = 30 * 60_000;

/** A reason short enough for a text. A failed CLI call's message is mostly the prompt it was given. */
const shortReason = (r?: string) =>
  !r
    ? "no reason given"
    : r.replace(/\s+/g, " ").replace(/Claude CLI (failed|not found).*$/, `Claude couldn't run on this Mac${/ETIMEDOUT|SIGTERM|timed out/i.test(r) ? " (it timed out)" : ""}`).slice(0, 160);

/** One post a due site a day, fact-checked first. See the header for why it skips. */
async function writeDue(live: boolean): Promise<number> {
  const began = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const cadences = cadencesDue();
  let failed = false;
  let any = false;
  // Each line is printed as soon as its site is done, so a run that's stopped
  // part-way still says what it wrote. No full stop at the end: ALICE joins them.
  const say = (line: string) => {
    any = true;
    console.log(line);
  };
  console.log(`Sentinel writing, ${today}${live ? "" : " (dry run, nothing written)"}:`);
  for (const cadence of cadences) {
    for (const site of await listScheduledContentSites(cadence)) {
      const host = hostOf(site.url);
      const todays = (await listSiteDrafts(site.id)).filter((d) => d.created_at?.slice(0, 10) === today);
      const done = todays.find((d) => d.change_id) ?? todays[0];
      if (done?.change_id) {
        say(`${host}: already has today's post, "${done.title}"`);
        continue;
      }
      if (done) {
        // A draft with no change behind it was held by the fact-check or stopped part-way.
        failed = true;
        say(`FAILED ${host}: today's post "${done.title}" was held back or didn't finish; it's a draft in Sentinel for a person to look at`);
        continue;
      }
      if (!live) {
        const saved = await savedPostDue(site.id);
        say(saved ? `${host}: would put out the saved post "${saved.title}" (fact-checked first)` : `${host}: would write about "${(await nextKeyword(site.id)) ?? "a fresh keyword (it would re-scan first)"}"`);
        continue;
      }
      if (Date.now() - began > WRITE_DEADLINE_MS) {
        failed = true;
        say(`FAILED ${host}: no post today, the run ran out of time before reaching it`);
        continue;
      }
      const attempt = () => runContentForSite(site, { factCheck: true }).catch((e: Error) => ({ site: site.url, status: "skipped" as const, reason: e.message, title: undefined, keyword: undefined }));
      let r = await attempt();
      if (r.status === "outdated") {
        // An out-of-date topic is dropped (its keyword is used up) and the next one is tried, once.
        say(`${host}: dropped "${r.keyword}", the topic is out of date`);
        r = await attempt();
      }
      if (r.status === "published") say(`${host}: wrote "${r.title}", live at the 08:15 publish`);
      else if (r.status === "queued") say(`${host}: wrote "${r.title}", waiting for approval in Sentinel`);
      else {
        failed = true;
        if (r.status === "held") say(`FAILED ${host}: the fact-check held "${r.title}" back (${shortReason(r.reason)}); it's a draft in Sentinel for a person to look at`);
        else if (r.status === "failed") say(`FAILED ${host}: wrote "${r.title}" but couldn't push it to the site (${shortReason(r.reason)}); \`sentinel.sh retry\` or the next publish sends it`);
        else if (r.status === "outdated") say(`FAILED ${host}: no post today, the next topic "${r.keyword}" was out of date too`);
        else say(`FAILED ${host}: no post today, ${shortReason(r.reason)}`);
      }
    }
  }
  if (!any) console.log("No site is due a post today");
  return failed ? 1 : 0;
}

const titleOf = (c: { after: Record<string, unknown> | null; kind: string }) =>
  typeof c.after?.title === "string" ? `"${c.after.title}"` : `a ${c.kind} change`;

/** The morning publish: one plain line a post, "FAILED" on any that needs a person. */
async function publishDue(live: boolean): Promise<number> {
  let failed = false;
  let any = false;
  const say = (line: string) => {
    any = true;
    console.log(line);
  };
  for (const site of await listAllSiteRows()) {
    const host = hostOf(site.url);
    const settings = await getSettings(site.id);
    if (settings.master_lock || settings.auto_paused) continue;
    // Oldest first, as they were written.
    const pending = (await listChanges(site.id)).filter((c) => c.status === "pending").reverse();
    for (const change of pending) {
      if (!live) {
        say(`${host}: would publish ${titleOf(change)}`);
        continue;
      }
      const r = await handleChangeAction(site, change, "approve").catch((e: Error) => ({ ok: false as const, status: 502, error: e.message }));
      if (r.ok) say(`OK ${host}: published ${titleOf(change)}`);
      else {
        failed = true;
        say(`FAILED ${host}: ${titleOf(change)} couldn't be published (${shortReason(r.error)})`);
      }
    }
    if (!live) continue;
    // An approved post whose push failed earlier (the write step's "couldn't push") goes now.
    const { results } = await applyApprovedWebly(site);
    for (const r of results) {
      if (r.ok) say(`OK ${host}: published a post that hadn't gone out earlier`);
      else {
        failed = true;
        say(`FAILED ${host}: a post approved earlier still couldn't be published (${shortReason(r.error)})`);
      }
    }
  }
  if (!any) console.log("No posts waiting to be published");
  return failed ? 1 : 0;
}

/** The drafts whose change is published but which still say otherwise (see the header). */
async function draftStatus(live: boolean): Promise<number> {
  let total = 0;
  for (const site of await listAllSiteRows()) {
    const published = new Set((await listChanges(site.id)).filter((c) => c.status === "published").map((c) => c.id));
    const stale = (await listSiteDrafts(site.id)).filter((d) => d.change_id && published.has(d.change_id) && d.status !== "published");
    for (const d of live ? stale : []) await updateDraft(site.id, d.id, { status: "published" });
    total += stale.length;
    console.log(`${hostOf(site.url)}: ${stale.length} draft(s) ${live ? "marked" : "would be marked"} published`);
  }
  if (!live) console.log(`${total} in all. Nothing changed; add --live to mark them.`);
  return 0;
}

async function job(name: string, live: boolean): Promise<number> {
  const results: unknown[] = [];
  let failed = false;
  if (name === "write") return writeDue(live);
  if (name === "publish") return publishDue(live);
  if (name === "draft-status") return draftStatus(live);
  if (name === "content") {
    const cadences = cadencesDue();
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
    const sites = (await Promise.all(CADENCES.map((c) => listScheduledContentSites(c)))).flat();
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
    throw new Error("job must be content, keywords, recheck, performance, write, publish or draft-status");
  }
  console.log(JSON.stringify({ job: name, live, results }, null, 2));
  return failed ? 1 : 0;
}

/**
 * Adds a static or Next.js site Sentinel writes to: its folder must be a clean
 * clone on main with the site's post list (blog/posts.json or app/blog/posts.ts),
 * every post already on it counted as published. Refuses a site that's already in.
 * Without --live it says what it would add.
 */
async function addSiteCmd(url: string, folder: string, flag: (name: string) => string | undefined, live: boolean): Promise<number> {
  const host = hostOf(url);
  const schedule = (flag("--schedule") ?? "off") as ContentSchedule;
  if (schedule !== "off" && !CADENCES.includes(schedule)) throw new Error(`--schedule must be off or ${CADENCES.join(", ")}`);
  const keywords = (flag("--keywords") ?? "").split("|").map((k) => k.trim()).filter(Boolean);
  const sites = await listAllSiteRows();
  if (sites.some((s) => hostOf(s.url).replace(/^www\./, "") === host.replace(/^www\./, ""))) {
    console.log(`${host} is a Sentinel site already, so nothing was added`);
    return 1;
  }
  const git = (...args: string[]) => execFileSync("git", ["-C", folder, ...args], { encoding: "utf8" }).trim();
  const branch = git("symbolic-ref", "--short", "HEAD");
  if (branch !== "main") throw new Error(`${folder} is on ${branch}, not main`);
  if (git("status", "--porcelain")) throw new Error(`${folder} has uncommitted changes`);
  const posts = await sitePosts(folder).catch(() => {
    throw new Error(`${folder} has no post list (blog/posts.json or app/blog/posts.ts); is the site's own blog change merged and pulled?`);
  });
  const say = `${host}: ${posts.length} post(s) already on the site, schedule ${schedule}, ${keywords.length} new keyword(s) to write about first`;
  if (!live) {
    console.log(`${say}. Would add it, with its brand from a fresh teardown. Nothing done; add --live to add it.`);
    return 0;
  }
  const operator = process.env.SENTINEL_DEV_OPERATOR_ID ?? sites[0]?.user_id ?? null;
  await addSite({ url: host, repo: folder, schedule, operator, keywords });
  console.log(`${say}. Added.`);
  return 0;
}

/**
 * Saves a written post ({ title, metaDescription, body, keyword, source? } in a
 * JSON file) to go out on a set day through the daily run, fact-check included.
 * One per site per day, and never a title the site already has.
 */
async function savePostCmd(name: string, file: string, on: string | undefined, live: boolean): Promise<number> {
  const site = await findSite(name);
  if (site.content_schedule === "off") throw new Error(`${hostOf(site.url)} has no writing schedule, so a saved post would never go out`);
  if (!on) throw new Error("--on=YYYY-MM-DD is needed: the day the post goes out");
  const p = JSON.parse(await readFile(file, "utf8")) as Record<string, string>;
  const title = String(p.title ?? "").trim();
  const norm = (t: string) => t.trim().toLowerCase();
  const [drafts, saved] = await Promise.all([listSiteDrafts(site.id), listSavedPosts(site.id)]);
  if ([...drafts, ...saved].some((d) => norm(d.title) === norm(title))) throw new Error(`${hostOf(site.url)} already has a post called "${title}"`);
  if (saved.some((s) => s.status === "waiting" && s.publish_on === on)) throw new Error(`${hostOf(site.url)} already has a saved post for ${on}`);
  const say = `${hostOf(site.url)}: "${title}" to go out on ${on}`;
  if (!live) {
    console.log(`${say}. Nothing saved; add --live to save it.`);
    return 0;
  }
  await savePost({ siteId: site.id, title, metaDescription: p.metaDescription, body: p.body, keyword: p.keyword, publishOn: on, source: p.source });
  console.log(`${say}. Saved.`);
  return 0;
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
  if (cmd === "add-site" && target && file) {
    const flag = (name: string) => flags.find((f) => f.startsWith(`${name}=`))?.slice(name.length + 1);
    return addSiteCmd(target, file, flag, has("--live"));
  }
  if (cmd === "save-post" && target && file) {
    return savePostCmd(target, file, flags.find((f) => f.startsWith("--on="))?.slice(5), has("--live"));
  }
  console.error("Usage: sentinel.sh health|seo <site>|history <site>|retry <site>|factcheck <site> <file>|teardown <domain>|write <site> [--n=3] [--publish]|job <content|keywords|recheck|performance|write|publish|draft-status> [--live]|add-site <url> <folder> [--schedule=...] [--keywords=a|b] [--live]|save-post <site> <post.json> --on=YYYY-MM-DD [--live]");
  return 2;
}

/** Pull Sentinel's data, run the command, push what it changed. */
async function withData(): Promise<number> {
  try {
    await pullData();
  } catch (e) {
    console.log(`FAILED Sentinel's data couldn't be fetched from GitHub, so nothing was run (${shortReason(e instanceof Error ? e.message : String(e))})`);
    return 2;
  }
  let code = 2;
  try {
    code = await main();
  } finally {
    try {
      await pushData(`Sentinel: ${process.argv.slice(2).join(" ") || "run"}`);
    } catch (e) {
      console.log(`FAILED Sentinel's data couldn't be saved to GitHub; it's kept on this Mac and goes up with the next run (${shortReason(e instanceof Error ? e.message : String(e))})`);
      code = Math.max(code, 1);
    }
  }
  return code;
}

withData().then(
  (code) => process.exit(code),
  (e) => {
    // "FAILED" so ALICE's report carries the reason instead of "no reason given".
    console.error(`FAILED ${e instanceof Error ? e.message : e}`);
    process.exit(2);
  },
);
