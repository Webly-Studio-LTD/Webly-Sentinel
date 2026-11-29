// Re-render every published Sentinel post on a site with the current renderer
// (full meta, keyword-named hero image, blog index, sitemap). Writes files only —
// review, build and commit in the site repo yourself.
//
//   npx tsx scripts/rerender-posts.ts <site-url> [--keep-slugs] [--drop=<changeId>,…]
//
// --keep-slugs  keep the URLs posts already have (use when they're live and indexed);
//               otherwise posts move to keyword slugs and the old files are removed.
// --drop        retire duplicate posts: files removed, change marked reverted.

import { promises as fs } from "fs";
import path from "path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fileDb } from "../lib/store/file-db";
import { isNextAppRouter, legacySlug, removePost, slugify, writePost } from "../lib/blog";
import type { ChangeRow, SiteRow } from "../lib/console-db";

async function main() {
  const [siteUrl, ...flags] = process.argv.slice(2);
  if (!siteUrl) throw new Error("usage: rerender-posts.ts <site-url> [--keep-slugs] [--drop=id,…]");
  const keepSlugs = flags.includes("--keep-slugs");
  const drop = (flags.find((f) => f.startsWith("--drop="))?.slice(7) ?? "").split(",").filter(Boolean);

  const db = fileDb() as unknown as SupabaseClient;
  const { data: site } = await db.from("sentinel_sites").select("*").eq("url", siteUrl).single<SiteRow>();
  if (!site?.git_repo_path) throw new Error(`no webly_git site for ${siteUrl}`);
  const repo = site.git_repo_path;
  const next = await isNextAppRouter(repo);

  const { data: changes } = await db
    .from("sentinel_changes")
    .select("*")
    .eq("site_id", site.id)
    .eq("kind", "content")
    .eq("status", "published")
    .order("created_at");
  const { data: drafts } = await db.from("sentinel_drafts").select("change_id, target_keyword").eq("site_id", site.id);
  const keywordFor = new Map((drafts ?? []).map((d) => [d.change_id as string, d.target_keyword as string]));

  const live: ChangeRow[] = [];
  for (const c of (changes ?? []) as ChangeRow[]) {
    // Posts from before the move to GitHub (29 Nov 2026) are kept without their
    // text, which is only on the site: re-rendering one would empty it.
    if (!c.after?.body) {
      console.log(`skipped ${c.id.slice(0, 8)}  ${c.after?.title ?? ""}: no text kept for it (published before the move)`);
      continue;
    }
    const title = (c.after?.title as string) ?? "";
    const keyword = (c.after?.keyword as string) || keywordFor.get(c.id) || title;
    const slug = (c.after?.slug as string) || (keepSlugs ? legacySlug(title) : slugify(keyword));
    const after = { ...c.after, keyword, slug, published: (c.after?.published as string) || c.created_at };
    const row = { ...c, after };

    if (drop.includes(c.id)) {
      await removePost(repo, site.url, row);
      await db.from("sentinel_changes").update({ status: "reverted", reverted_at: new Date().toISOString(), after }).eq("id", c.id);
      console.log(`dropped  ${c.id.slice(0, 8)}  ${title}`);
    } else {
      await db.from("sentinel_changes").update({ after }).eq("id", c.id);
      live.push(row);
    }
    // Old truncated-slug files from before this renderer.
    const old = legacySlug(title);
    if (old !== slug || drop.includes(c.id)) {
      await fs.rm(next ? path.join(repo, "app/blog", old) : path.join(repo, "blog", `${old}.html`), {
        recursive: true,
        force: true,
      });
      await fs.rm(path.join(repo, "blog", `${old}.html`), { force: true });
    }
  }

  // Twice, so every post's "More from the blog" sees the full set.
  for (let pass = 0; pass < 2; pass++) {
    for (const c of live) await writePost(repo, site.url, c);
  }
  for (const c of live) console.log(`rendered ${c.id.slice(0, 8)}  /blog/${c.after?.slug}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
