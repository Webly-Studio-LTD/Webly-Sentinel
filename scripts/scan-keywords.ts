// Live keyword scan for one or more sites: crawl each live site and append fresh,
// non-overlapping target keywords to its focus_keywords.
//
//   npx tsx scripts/scan-keywords.ts <site-url> [<site-url> …] [--count=10]

import { createClient } from "@supabase/supabase-js";
import type { SiteRow } from "../lib/console-db";
import { refreshKeywords } from "../lib/keyword-scan";

async function main() {
  const args = process.argv.slice(2);
  const count = Number(args.find((a) => a.startsWith("--count="))?.slice(8) ?? 10);
  const urls = args.filter((a) => !a.startsWith("--"));
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  const results = await Promise.all(
    urls.map(async (url) => {
      const { data: site } = await db.from("sentinel_sites").select("*").eq("url", url).single<SiteRow>();
      if (!site) return { site: url, error: "not a Sentinel site" };
      return refreshKeywords(site, count).catch((e: Error) => ({ site: url, error: e.message }));
    }),
  );
  console.log(JSON.stringify(results, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
