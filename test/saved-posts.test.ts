// Saved posts (lib/saved-posts.ts): a post written earlier goes out on its day
// through the daily writer instead of a new one, once, and its keyword isn't
// written about again meanwhile. No model is called: the fact-check is off and
// the site is locked (approval needed), so nothing is pushed. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.SENTINEL_DATA_DIR = mkdtempSync(path.join(tmpdir(), "sentinel-saved-"));

async function site() {
  const repo = mkdtempSync(path.join(tmpdir(), "sentinel-saved-site-"));
  mkdirSync(path.join(repo, "blog"));
  writeFileSync(path.join(repo, "blog/posts.json"), "[]");
  const { addSite } = await import("../scripts/seed-store");
  const db = await import("../lib/console-db");
  const teardown = async () => ({ brandSummary: "Trainer cleaning", positioning: "Shop", audience: "UK" });
  await addSite({ url: `saved-${Math.random().toString(36).slice(2, 8)}.invalid`, repo, schedule: "daily", operator: "op", keywords: ["how to clean suede", "how to get mud out of trainers"], teardown });
  const all = await db.listAllSiteRows();
  const s = all[all.length - 1];
  await db.updateSettings(s.id, { master_lock: true });
  return s;
}

const POST = { title: "How to Get Mud Out of Trainers", metaDescription: "Let it dry, brush, then wash.", body: "Let the mud dry first.\n\n## Then brush\n\nA soft brush.", keyword: "how to get mud out of trainers" };

test("a saved post is due on its day, not before, and earliest first", async () => {
  const s = await site();
  const { savePost, savedPostDue } = await import("../lib/saved-posts");
  await savePost({ siteId: s.id, ...POST, publishOn: "2026-12-15" });
  await savePost({ siteId: s.id, ...POST, title: "Second", keyword: "second", publishOn: "2026-12-14" });
  assert.equal(await savedPostDue(s.id, new Date("2026-12-13T06:00:00Z")), null);
  assert.equal((await savedPostDue(s.id, new Date("2026-12-14T06:00:00Z")))?.title, "Second");
  assert.equal((await savedPostDue(s.id, new Date("2026-12-20T06:00:00Z")))?.title, "Second", "a missed day still goes out, oldest first");
  await assert.rejects(savePost({ siteId: s.id, ...POST, publishOn: "14 Dec" }), /YYYY-MM-DD/);
  await assert.rejects(savePost({ siteId: s.id, ...POST, body: " ", publishOn: "2026-12-16" }), /no body/);
});

test("a waiting saved post's keyword isn't picked for a new post", async () => {
  const s = await site();
  const { savePost } = await import("../lib/saved-posts");
  const { nextKeyword } = await import("../lib/blog-scheduler");
  assert.equal(await nextKeyword(s.id), "how to clean suede");
  await savePost({ siteId: s.id, ...POST, keyword: "How to clean suede", publishOn: "2099-01-01" });
  assert.equal(await nextKeyword(s.id), "how to get mud out of trainers");
});

test("on its day the writer puts out the saved post as written, once, and writes nothing new", async () => {
  const s = await site();
  const { savePost, listSavedPosts } = await import("../lib/saved-posts");
  const { runContentForSite } = await import("../lib/blog-scheduler");
  const db = await import("../lib/console-db");
  const today = new Date().toISOString().slice(0, 10);
  await savePost({ siteId: s.id, ...POST, publishOn: today });

  const r = await runContentForSite(s, { factCheck: false });
  assert.equal(r.status, "queued", "locked site: waits for approval, nothing pushed");
  assert.equal(r.title, POST.title);
  assert.equal(r.keyword, POST.keyword);
  const [draft] = await db.listSiteDrafts(s.id).then((d) => d.filter((x) => x.title === POST.title));
  assert.equal(draft.body, POST.body);
  assert.equal(draft.meta_description, POST.metaDescription);
  assert.ok(draft.change_id, "a change for the publish step, like any day's post");
  assert.equal(draft.created_at.slice(0, 10), today, "counts as today's post for the once-a-day check");
  const [saved] = await listSavedPosts(s.id);
  assert.equal(saved.status, "used");
  assert.ok(saved.used_at);
});

test("a saved post isn't used up when its day's run is skipped before anything is written", async () => {
  const s = await site();
  const { savePost, listSavedPosts } = await import("../lib/saved-posts");
  const { runContentForSite } = await import("../lib/blog-scheduler");
  const db = await import("../lib/console-db");
  await savePost({ siteId: s.id, ...POST, publishOn: new Date().toISOString().slice(0, 10) });
  // Ten open changes: the blast-radius cap skips the run before anything is written.
  const { fileDb } = await import("../lib/store/file-db");
  for (let i = 0; i < 10; i++) await (fileDb() as any).from("sentinel_changes").insert({ site_id: s.id, kind: "content", status: "pending" });
  const r = await runContentForSite(s, { factCheck: false });
  assert.equal(r.status, "skipped");
  assert.equal((await listSavedPosts(s.id))[0].status, "waiting", "still there for the next run");
  assert.equal((await db.listSiteDrafts(s.id)).length, 0);
});
