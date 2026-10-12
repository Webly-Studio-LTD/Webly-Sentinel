// Daily local auto-approve step for Sentinel's webly_git sites. The cloud
// sentinel-content routine can only write draft rows to Supabase — it has no
// filesystem access to the local git checkouts that lib/webly-channel.ts needs
// to actually render and push a client site's article page. This script is the
// part that does need to run on this Mac: approve (and thereby publish) any
// pending change for a site that has opted into auto-approve (master_lock off).
//
// Invoked by scripts/auto-approve.sh, which boots a local Sentinel dev server
// first (the approve API this hits requires that server running).

import { createClient } from "@supabase/supabase-js";

const PORT = process.env.SENTINEL_PORT ?? "3901";
const BASE = `http://localhost:${PORT}`;

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const { data: settings, error: settingsErr } = await supabase
  .from("sentinel_settings")
  .select("site_id")
  .eq("master_lock", false)
  .eq("auto_paused", false);
if (settingsErr) throw settingsErr;

if (!settings.length) {
  console.log("No sites with auto-approve on. Nothing to do.");
  process.exit(0);
}

const siteIds = settings.map((s) => s.site_id);

const { data: changes, error: changesErr } = await supabase
  .from("sentinel_changes")
  .select("id, site_id")
  .in("site_id", siteIds)
  .eq("status", "pending")
  .order("created_at", { ascending: true });
if (changesErr) throw changesErr;

if (!changes.length) {
  console.log("No pending changes on auto-approved sites.");
  process.exit(0);
}

console.log(`Approving ${changes.length} pending change(s)...`);

let failures = 0;
for (const change of changes) {
  const res = await fetch(`${BASE}/api/console/sites/${change.site_id}/changes/${change.id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "approve" }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) {
    failures++;
    console.error(`FAILED site=${change.site_id} change=${change.id}:`, body.error ?? res.status);
  } else {
    console.log(`OK site=${change.site_id} change=${change.id} -> ${body.status} (${body.ref ?? ""})`);
  }
}

if (failures) process.exit(1);
