// One-off: rebuild Sentinel's data after the move off Supabase (29 Nov 2026).
// The old data couldn't be exported (the project was blocked), so the founders
// chose to start fresh. What matters is rebuilt from what is still on disk:
//
//   - the three sites Sentinel posts to, with auto-approve on (James's choice
//     since 17 Aug 2026), as they were before the move;
//   - every post already on each site, read from the site's own post index, as
//     a published change and its draft, so its keyword counts as used and the
//     health check knows when the last post went out;
//   - each site's brand (summary, positioning, audience) from a fresh teardown.
//     Keywords are topped up by the 07:30 job, or by the writer when it runs dry.
//
// Northbound Visuals was paused and isn't added. Old drafts that were held,
// teardown history, tasks and page-speed history are not rebuilt.
//
//   tsx scripts/seed-store.ts          shows what it would add
//   tsx scripts/seed-store.ts --live   adds it (refuses if there are sites already)

import { promises as fs } from "fs";
import path from "path";
import { fileDb } from "../lib/store/file-db";
import { dataDir } from "../lib/store/file-db";
import { runTeardown } from "../lib/teardown";
import type { Teardown } from "../lib/types";
import type { ContentSchedule } from "../lib/console-db";

const WEBLY = "/Users/Shared/Webly";

const SITES = [
  { url: "thefreshstep.com", repo: `${WEBLY}/Fresh-Step` },
  { url: "horizn-app.com", repo: `${WEBLY}/Horizn-Site/website` },
  { url: "gameassistant.co.uk", repo: `${WEBLY}/gameassistant-site` },
];

interface Post {
  slug: string;
  title: string;
  description?: string;
  keyword?: string;
  published: string;
  modified?: string;
}

/** The site's own list of Sentinel posts: app/blog/posts.ts (Next.js) or blog/posts.json (static). */
export async function sitePosts(repo: string): Promise<Post[]> {
  const next = path.join(repo, "app/blog/posts.ts");
  const raw = await fs.readFile(next, "utf8").catch(() => null);
  if (raw !== null) return JSON.parse(raw.slice(raw.indexOf("= [") + 2, raw.lastIndexOf("]") + 1));
  return JSON.parse(await fs.readFile(path.join(repo, "blog/posts.json"), "utf8"));
}

/**
 * Adds one site to the store: its row (auto-approve on), its brand from a fresh
 * teardown, and every post already on it as a published change and draft, so
 * their keywords count as used and the health check knows when the last post
 * went out. `keywords` are added after those, unused, to write about first.
 */
export async function addSite(o: {
  url: string;
  repo: string;
  schedule: ContentSchedule;
  operator: string | null;
  keywords?: string[];
  db?: ReturnType<typeof fileDb>;
  teardown?: (url: string) => Promise<Pick<Teardown, "brandSummary" | "positioning" | "audience">>;
}): Promise<{ id: string; posts: number }> {
  const db = o.db ?? fileDb();
  const posts = (await sitePosts(o.repo)).sort((a, b) => a.published.localeCompare(b.published));
  const keywords = posts.map((p) => (p.keyword || p.title).trim().toLowerCase());
  const extra = (o.keywords ?? []).map((k) => k.trim().toLowerCase()).filter((k) => k && !keywords.includes(k));
  const teardown = await (o.teardown ?? runTeardown)(o.url);
  const { data: site } = await db
    .from("sentinel_sites")
    // The operator the local console acts as, so it lists the site.
    .insert({ user_id: o.operator, url: o.url, write_channel: "webly_git", git_repo_path: o.repo, git_push: true, git_branch: "main", content_schedule: o.schedule })
    .select("*")
    .single();
  const id = (site as { id: string }).id;
  await db.from("sentinel_settings").insert({ site_id: id, master_lock: false, auto_paused: false });
  await db.from("sentinel_brand").insert({
    site_id: id,
    summary: teardown.brandSummary,
    positioning: teardown.positioning,
    audience: teardown.audience,
    focus_keywords: [...keywords, ...extra],
  });

  for (const p of posts) {
    const keyword = (p.keyword || p.title).trim().toLowerCase();
    const at = p.published;
    const out = p.modified ?? p.published;
    const { data: change } = await db
      .from("sentinel_changes")
      .insert({
        site_id: id,
        kind: "content",
        status: "published",
        source: "auto",
        before: { title: p.title },
        after: { title: p.title, metaDescription: p.description ?? "", keyword, slug: p.slug },
        diff: { label: "Published before the site was added to Sentinel's data", removed: "(no article)", added: p.title },
        created_at: at,
        approved_at: at,
        published_at: out,
      })
      .select("id")
      .single();
    await db.from("sentinel_drafts").insert({
      site_id: id,
      change_id: (change as { id: string }).id,
      title: p.title,
      body: "(Published before the site was added to Sentinel's data; the post itself is on the site.)",
      meta_description: p.description ?? null,
      target_keyword: keyword,
      status: "published",
      created_at: at,
    });
  }
  return { id, posts: posts.length };
}

async function main() {
  const live = process.argv.includes("--live");
  const db = fileDb();
  const { data: existing } = await db.from("sentinel_sites").select("id");
  if ((existing as unknown[]).length) {
    console.log(`There are sites in ${dataDir()} already, so nothing was added.`);
    return 1;
  }

  for (const s of SITES) {
    const posts = await sitePosts(s.repo);
    const last = posts.sort((a, b) => a.published.localeCompare(b.published)).at(-1);
    if (!live) {
      console.log(`${s.url}: ${posts.length} posts on the site, the newest "${last?.title}" (${last?.modified ?? last?.published}); would add the site and a teardown of it`);
      continue;
    }
    await addSite({ url: s.url, repo: s.repo, schedule: "daily", operator: process.env.SENTINEL_DEV_OPERATOR_ID ?? null });
    console.log(`${s.url}: added, with ${posts.length} posts already on the site and its brand from a fresh teardown`);
  }
  return 0;
}

if (process.argv[1]?.endsWith("seed-store.ts")) {
  main().then(
    (code) => process.exit(code),
    (e) => {
      console.error(`FAILED ${e instanceof Error ? e.message : e}`);
      process.exit(2);
    },
  );
}
