// Adding a site to Sentinel's data (`sentinel.sh add-site`): the posts already on
// it count as published, new keywords come after theirs, and drafts say
// "published". The teardown is a stand-in, so no network. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

test("a site is added with its existing posts as published, and its new keywords next in line", async () => {
  process.env.SENTINEL_DATA_DIR = mkdtempSync(path.join(tmpdir(), "sentinel-add-"));
  const repo = mkdtempSync(path.join(tmpdir(), "sentinel-add-site-"));
  mkdirSync(path.join(repo, "blog"));
  writeFileSync(
    path.join(repo, "blog/posts.json"),
    JSON.stringify([
      { slug: "newer", title: "Newer Post", description: "N", keyword: "newer post", published: "2026-12-12T00:00:00.000Z" },
      { slug: "older", title: "Older Post", description: "O", published: "2026-07-15T00:00:00.000Z" },
    ]),
  );
  const { addSite } = await import("../scripts/seed-store");
  const db = await import("../lib/console-db");
  const { nextKeyword } = await import("../lib/blog-scheduler");
  const teardown = async () => ({ brandSummary: "Apps and software", positioning: "Studio", audience: "UK businesses" });

  const r = await addSite({ url: "example.invalid", repo, schedule: "mon_wed_fri", operator: "op", keywords: ["What is llms.txt", "older post"], teardown });
  assert.equal(r.posts, 2);
  const [site] = await db.listAllSiteRows();
  assert.equal(site.url, "example.invalid");
  assert.equal(site.content_schedule, "mon_wed_fri");
  assert.equal(site.git_repo_path, repo);
  assert.equal(site.write_channel, "webly_git");
  assert.equal((await db.getSettings(site.id)).master_lock, false, "auto-approve on, like the other sites");
  assert.deepEqual((await db.getBrand(site.id))?.focus_keywords, ["older post", "newer post", "what is llms.txt"], "oldest first, a repeat dropped");
  assert.equal(await nextKeyword(site.id), "what is llms.txt", "the first post is about a new keyword");
  const changes = await db.listChanges(site.id);
  assert.deepEqual(changes.map((c) => [c.status, c.published_at]), [["published", "2026-12-12T00:00:00.000Z"], ["published", "2026-07-15T00:00:00.000Z"]]);
  assert.deepEqual((await db.listSiteDrafts(site.id)).map((d) => d.status), ["published", "published"]);
});
