// The file store stands in for Supabase, so these drive it through the same
// data functions the morning run uses. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const fresh = () => {
  const dir = mkdtempSync(path.join(tmpdir(), "sentinel-store-"));
  process.env.SENTINEL_DATA_DIR = dir;
  return dir;
};

test("a new site gets the defaults Postgres used to give it, and its settings row", async () => {
  const dir = fresh();
  const db = await import("../lib/console-db");
  const site = await db.createSite("op-1", "example.co.uk");
  assert.match(site.id, /^[0-9a-f-]{36}$/);
  assert.equal(site.content_schedule, "off");
  assert.equal(site.write_channel, "wordpress");
  assert.equal(site.git_branch, "main");
  assert.ok(site.created_at);
  const settings = await db.getSettings(site.id);
  assert.deepEqual(settings, { site_id: site.id, master_lock: true, pro_view: false, auto_paused: false });
  assert.equal(JSON.parse(readFileSync(path.join(dir, "sentinel_sites.json"), "utf8")).length, 1);
  assert.deepEqual((await db.listSitesFor("op-1")).map((s) => s.url), ["example.co.uk"]);
  assert.deepEqual(await db.listSitesFor("someone-else"), []);
});

test("updates, scheduled-site lists and settings changes land in the files", async () => {
  fresh();
  const db = await import("../lib/console-db");
  const a = await db.createSite("op", "a.com");
  const b = await db.createSite("op", "b.com");
  await db.updateSite(a.id, { content_schedule: "daily", write_channel: "webly_git", git_repo_path: "/tmp/a" });
  await db.updateSite(b.id, { content_schedule: "weekly" });
  assert.deepEqual((await db.listScheduledContentSites("daily")).map((s) => s.url), ["a.com"]);
  assert.deepEqual((await db.listScheduledContentSites("weekly")).map((s) => s.url), ["b.com"]);
  const c = await db.createSite("op", "c.com");
  await db.updateSite(c.id, { content_schedule: "mon_wed_fri" });
  assert.deepEqual((await db.listScheduledContentSites("mon_wed_fri")).map((s) => s.url), ["c.com"]);
  await db.updateSettings(a.id, { master_lock: false });
  assert.equal((await db.getSettings(a.id)).master_lock, false);
  assert.equal((await db.getSettings(b.id)).master_lock, true, "only that site's row changed");
});

test("brand upserts merge into one row a site, and only the asked-for columns come back", async () => {
  fresh();
  const db = await import("../lib/console-db");
  const s = await db.createSite("op", "a.com");
  await db.upsertBrand(s.id, { summary: "Trainer cleaning", focus_keywords: ["one"] });
  await db.upsertBrand(s.id, { focus_keywords: ["one", "two"] });
  const brand = await db.getBrand(s.id);
  assert.deepEqual(brand, { site_id: s.id, summary: "Trainer cleaning", positioning: null, audience: null, tone: null, focus_keywords: ["one", "two"] });
  assert.equal(await db.getBrand("nope"), null);
});

test("drafts and changes: newest first, status stamps, and the hourly count the kill switch reads", async () => {
  fresh();
  const db = await import("../lib/console-db");
  const s = await db.createSite("op", "a.com");
  const d1 = await db.insertDraft(s.id, { title: "First", body: "x", meta_description: null, target_keyword: "k1" });
  await new Promise((r) => setTimeout(r, 5));
  const d2 = await db.insertDraft(s.id, { title: "Second", body: "y", meta_description: null, target_keyword: "k2" });
  assert.equal(d1.status, "draft");
  assert.deepEqual((await db.listSiteDrafts(s.id)).map((d) => d.title), ["Second", "First"]);
  await db.updateDraft(s.id, d2.id, { status: "queued" });
  assert.equal((await db.getDraft(s.id, d2.id))?.status, "queued");
  assert.equal(await db.getDraft("other-site", d2.id), null, "scoped to the site");

  assert.equal(await db.insertChanges(s.id, [{ kind: "content", target: null, before: null, after: { title: "First" }, diff: null }]), 1);
  const [c] = await db.listChanges(s.id);
  assert.equal(c.status, "pending");
  assert.equal(c.source, "manual");
  assert.equal(await db.recentChangeCount(s.id), 0, "not approved yet");
  await db.setChangeStatus(s.id, c.id, "approved");
  assert.equal(await db.recentChangeCount(s.id), 1);
  await db.setChangeStatus(s.id, c.id, "published");
  const done = await db.getChange(s.id, c.id);
  assert.equal(done?.status, "published");
  assert.ok(done?.approved_at && done?.published_at);
});

test("a draft says published once its change is published, and only that draft", async () => {
  fresh();
  const db = await import("../lib/console-db");
  const s = await db.createSite("op", "a.com");
  const other = await db.createSite("op", "b.com");
  await db.insertChanges(s.id, [
    { kind: "content", target: null, before: null, after: { title: "One" }, diff: null },
    { kind: "content", target: null, before: null, after: { title: "Two" }, diff: null },
  ]);
  const [c1, c2] = await db.listChanges(s.id);
  const d1 = await db.insertDraft(s.id, { title: "One", body: "x", meta_description: null, target_keyword: "k1" });
  const d2 = await db.insertDraft(s.id, { title: "Two", body: "y", meta_description: null, target_keyword: "k2" });
  const held = await db.insertDraft(s.id, { title: "Held", body: "z", meta_description: null, target_keyword: "k3" });
  await db.updateDraft(s.id, d1.id, { change_id: c1.id, status: "queued" });
  await db.updateDraft(s.id, d2.id, { change_id: c2.id, status: "queued" });

  await db.setChangeStatus(s.id, c1.id, "approved");
  assert.equal((await db.getDraft(s.id, d1.id))?.status, "queued", "approved isn't published yet");
  await db.setChangeStatus(s.id, c1.id, "published");
  assert.equal((await db.getDraft(s.id, d1.id))?.status, "published");
  assert.equal((await db.getDraft(s.id, d2.id))?.status, "queued", "another change's draft is left alone");
  assert.equal((await db.getDraft(s.id, held.id))?.status, "draft", "a draft with no change is left alone");
  await db.setChangeStatus(other.id, c2.id, "published");
  assert.equal((await db.getDraft(s.id, d2.id))?.status, "queued", "scoped to the site");
});

test("tasks order open before done, then oldest first; like() matches the perf tasks", async () => {
  fresh();
  const { fileDb } = await import("../lib/store/file-db");
  const db = await import("../lib/console-db");
  const s = await db.createSite("op", "a.com");
  const t = fileDb();
  await t.from("sentinel_tasks").insert([
    { site_id: s.id, kind: "perf:lcp", title: "Speed", status: "done", created_at: "2026-01-01T00:00:00Z" },
    { site_id: s.id, kind: "meta", title: "Meta", created_at: "2026-01-03T00:00:00Z" },
    { site_id: s.id, kind: "perf:cls", title: "Shift", created_at: "2026-01-02T00:00:00Z" },
  ]);
  assert.deepEqual((await db.listTasks(s.id)).map((x) => x.title), ["Shift", "Meta", "Speed"]);
  const { data } = await t.from("sentinel_tasks").select("title").eq("site_id", s.id).like("kind", "perf:%");
  assert.deepEqual((data as { title: string }[]).map((x) => x.title).sort(), ["Shift", "Speed"]);
});

test("single() without a row is an error and maybeSingle() is null, as with Supabase", async () => {
  fresh();
  const { fileDb } = await import("../lib/store/file-db");
  const none = await fileDb().from("sentinel_sites").select("*").eq("id", "x").single();
  assert.ok(none.error);
  const maybe = await fileDb().from("sentinel_sites").select("*").eq("id", "x").maybeSingle();
  assert.deepEqual([maybe.data, maybe.error], [null, null]);
  const head = await fileDb().from("sentinel_sites").select("id", { count: "exact", head: true });
  assert.deepEqual([head.data, head.count], [null, 0]);
});

test("a broken table file is reported, not read as empty", async () => {
  const dir = fresh();
  writeFileSync(path.join(dir, "sentinel_sites.json"), "{ not json");
  const db = await import("../lib/console-db");
  await assert.rejects(db.listAllSiteRows(), /sentinel_sites\.json can't be read/);
});

test("joins are refused plainly rather than returning wrong data", async () => {
  fresh();
  const { fileDb } = await import("../lib/store/file-db");
  const r = await fileDb().from("sentinel_site_clients").select("site:sentinel_sites(*)").eq("user_id", "u");
  assert.match(r.error?.message ?? "", /joins aren't supported/);
});

test("a run's changes are committed and pushed, and the next run on another copy sees them", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "sentinel-sync-"));
  const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, stdio: "pipe" }).toString().trim();
  const remote = path.join(root, "remote.git");
  git(root, "init", "--bare", "--quiet", "-b", "main", remote);
  const a = path.join(root, "a");
  const b = path.join(root, "b");
  for (const d of [a, b]) {
    git(root, "clone", "--quiet", remote, d);
    git(d, "config", "user.email", "test@example.com");
    git(d, "config", "user.name", "Test");
  }
  writeFileSync(path.join(a, "README.md"), "data\n");
  git(a, "add", "-A");
  git(a, "commit", "--quiet", "-m", "start");
  git(a, "push", "--quiet", "-u", "origin", "main");
  git(b, "pull", "--quiet", "origin", "main");
  git(b, "branch", "--quiet", "--set-upstream-to=origin/main", "main");

  const { pullData, pushData } = await import("../lib/store/sync");
  const { FileDb } = await import("../lib/store/file-db");
  await pullData(a);
  await new FileDb(a).from("sentinel_sites").insert({ url: "a.com" });
  assert.equal(await pushData("Sentinel: test", a), true);
  assert.equal(await pushData("Sentinel: nothing new", a), false, "nothing to push the second time");
  assert.equal(git(a, "log", "-1", "--format=%s"), "Sentinel: test");

  await pullData(b);
  const { data } = await new FileDb(b).from("sentinel_sites").select("url");
  assert.deepEqual(data, [{ url: "a.com" }]);

  // A change left uncommitted by a stopped run is kept and goes up with the next one.
  await new FileDb(b).from("sentinel_sites").insert({ url: "b.com" });
  await pullData(b);
  assert.equal(git(b, "status", "--porcelain"), "");
  await pushData("Sentinel: later", b);
  await pullData(a);
  const after = await new FileDb(a).from("sentinel_sites").select("url").order("url");
  assert.deepEqual(after.data, [{ url: "a.com" }, { url: "b.com" }]);
});

test("an undefined value leaves the column alone, as it did when Supabase sent rows as JSON", async () => {
  fresh();
  const db = await import("../lib/console-db");
  const s = await db.createSite("op", "a.com");
  await db.upsertBrand(s.id, { summary: "Kept", positioning: "Also kept" });
  await db.upsertBrand(s.id, { summary: undefined, positioning: undefined, tone: "warm" });
  const b = await db.getBrand(s.id);
  assert.deepEqual([b?.summary, b?.positioning, b?.tone], ["Kept", "Also kept", "warm"]);
  await db.insertChanges(s.id, [{ kind: "content", target: null, before: null, after: null, diff: null, status: undefined }]);
  const [c] = await db.listChanges(s.id);
  assert.deepEqual([c.status, c.source], ["pending", "manual"], "the defaults still apply");
});

test("when this Mac's data and GitHub's clash, the pull is undone and says so, leaving no conflict markers", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "sentinel-clash-"));
  const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, stdio: "pipe" }).toString().trim();
  const remote = path.join(root, "remote.git");
  git(root, "init", "--bare", "--quiet", "-b", "main", remote);
  const a = path.join(root, "a");
  const b = path.join(root, "b");
  git(root, "clone", "--quiet", remote, a);
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "T"]]) git(a, "config", k, v);
  writeFileSync(path.join(a, "sentinel_sites.json"), "[]\n");
  git(a, "add", "-A");
  git(a, "commit", "--quiet", "-m", "start");
  git(a, "push", "--quiet", "-u", "origin", "main");
  git(root, "clone", "--quiet", remote, b);
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "T"]]) git(b, "config", k, v);
  writeFileSync(path.join(b, "sentinel_sites.json"), '[{"url":"from-github"}]\n');
  git(b, "commit", "--quiet", "-am", "edited on GitHub");
  git(b, "push", "--quiet");
  writeFileSync(path.join(a, "sentinel_sites.json"), '[{"url":"from-this-mac"}]\n');

  const { pullData } = await import("../lib/store/sync");
  await assert.rejects(pullData(a), /both changed .*sentinel_sites\.json.* a person needs to sort it out/);
  assert.equal(readFileSync(path.join(a, "sentinel_sites.json"), "utf8"), '[{"url":"from-this-mac"}]\n', "this Mac's version is kept, with no markers");
  assert.ok(!/rebase/i.test(git(a, "status")), "not left mid-rebase");
});

test("which schedules are due: daily every day, weekly on Mondays, mon_wed_fri on those three days", async () => {
  const { cadencesDue } = await import("../lib/console-db");
  // 14 Dec 2026 is a Monday.
  const day = (n: number) => cadencesDue(new Date(Date.UTC(2026, 11, 14 + n, 6)));
  assert.deepEqual(day(0), ["daily", "weekly", "mon_wed_fri"]);
  assert.deepEqual(day(1), ["daily"]);
  assert.deepEqual(day(2), ["daily", "mon_wed_fri"]);
  assert.deepEqual(day(3), ["daily"]);
  assert.deepEqual(day(4), ["daily", "mon_wed_fri"]);
  assert.deepEqual(day(5), ["daily"]);
  assert.deepEqual(day(6), ["daily"]);
});
