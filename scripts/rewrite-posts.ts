// Rewrite every published Sentinel post on a site to the current long-form brief
// (lib/blog-scheduler.ts writeArticle), keeping each post's keyword, slug and
// original publish date so URLs don't move, then re-render the site's blog.
// Writes files only — review, build and commit in the site repo yourself.
//
//   npx tsx scripts/rewrite-posts.ts <site-url> [<site-url> …] [--min-words=1300] [--force]
//     [--only=<keyword>] [--angles=<file.json>]   { "<keyword>": "<what this post covers that the others don't>" }

import { readFileSync } from "fs";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fileDb } from "../lib/store/file-db";
import { writePost } from "../lib/blog";
import { writeArticle } from "../lib/blog-scheduler";
import type { ChangeRow, SiteRow } from "../lib/console-db";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

async function main() {
  const args = process.argv.slice(2);
  const minWords = Number(args.find((a) => a.startsWith("--min-words="))?.slice(12) ?? 1300);
  const force = args.includes("--force");
  const only = args.find((a) => a.startsWith("--only="))?.slice(7).toLowerCase();
  const anglesFile = args.find((a) => a.startsWith("--angles="))?.slice(9);
  const angles: Record<string, string> = anglesFile ? JSON.parse(readFileSync(anglesFile, "utf8")) : {};
  const urls = args.filter((a) => !a.startsWith("--"));
  const db = fileDb() as unknown as SupabaseClient;

  await Promise.all(
    urls.map(async (url) => {
      const { data: site } = await db.from("sentinel_sites").select("*").eq("url", url).single<SiteRow>();
      if (!site?.git_repo_path) return console.log(`${url}: no webly_git site`);
      const { data } = await db
        .from("sentinel_changes")
        .select("*")
        .eq("site_id", site.id)
        .eq("kind", "content")
        .eq("status", "published")
        .order("created_at");
      const changes = (data ?? []) as ChangeRow[];

      const rewrite = async (c: ChangeRow) => {
        const body = (c.after?.body as string) ?? "";
        const kw = ((c.after?.keyword as string) || "").toLowerCase();
        if (only && kw !== only) return;
        // Posts from before the move to GitHub (29 Nov 2026) are kept without their text.
        if (!body) {
          console.log(`${url}  skipped  ${c.after?.title}: no text kept for it (published before the move)`);
          return;
        }
        if (!force && words(body) >= minWords) {
          console.log(`${url}  kept     ${words(body)}w  ${c.after?.title}`);
          return;
        }
        const keyword = (c.after?.keyword as string) || (c.after?.title as string);
        const others = changes.filter((o) => o.id !== c.id).map((o) => o.after?.title as string);
        try {
          const a = await writeArticle(site, keyword, others, angles[keyword.toLowerCase()]);
          const after = { ...c.after, title: a.title, body: a.body, metaDescription: a.metaDescription };
          await db.from("sentinel_changes").update({ after }).eq("id", c.id);
          await db
            .from("sentinel_drafts")
            .update({ title: a.title, body: a.body, meta_description: a.metaDescription })
            .eq("change_id", c.id);
          c.after = after;
          console.log(`${url}  rewrote  ${words(body)}→${words(a.body)}w  ${a.title}`);
        } catch (e) {
          console.log(`${url}  FAILED   ${c.after?.title}: ${e instanceof Error ? e.message : e}`);
        }
      };
      // Three at a time per site.
      for (let i = 0; i < changes.length; i += 3) await Promise.all(changes.slice(i, i + 3).map(rewrite));

      // Twice, so every post's related links see the final titles.
      for (let pass = 0; pass < 2; pass++) {
        for (const c of changes) await writePost(site.git_repo_path!, site.url, c);
      }
      console.log(`${url}  re-rendered ${changes.length} posts`);
    }),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
