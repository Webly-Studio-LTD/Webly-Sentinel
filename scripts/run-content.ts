// Generate and publish N posts per site now, through the same path as the daily
// content job (next focus keyword → brand-voice post → auto-approve → apply).
//
//   npx tsx scripts/run-content.ts <site-url> [<site-url> …] [--n=3]

import { createClient } from "@supabase/supabase-js";
import { runContentForSite } from "../lib/blog-scheduler";
import type { SiteRow } from "../lib/console-db";

async function main() {
  const args = process.argv.slice(2);
  const n = Number(args.find((a) => a.startsWith("--n="))?.slice(4) ?? 1);
  const urls = args.filter((a) => !a.startsWith("--"));
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  await Promise.all(
    urls.map(async (url) => {
      for (let i = 0; i < n; i++) {
        const { data: site } = await db.from("sentinel_sites").select("*").eq("url", url).single<SiteRow>();
        if (!site) return console.log(`${url}: not a Sentinel site`);
        const r = await runContentForSite(site).catch((e: Error) => ({ site: url, status: "error", reason: e.message }));
        console.log(JSON.stringify(r));
      }
    }),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
