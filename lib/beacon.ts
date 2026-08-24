// Notifies Web-ly's Beacon CRM of a new free-teardown lead, via the beacon-ingest
// Edge Function (not a raw beacon_records insert — the ingest function is what
// actually creates the beacon_notifications row and fires the Expo push; a direct
// REST insert into beacon_records bypasses notification entirely).
const BEACON_INGEST_URL =
  process.env.BEACON_INGEST_URL ??
  "https://ylyzzukmqbptolcdlwna.supabase.co/functions/v1/beacon-ingest/v1/enquiries";

/** Best-effort: failures here must never affect the free-teardown response. */
export async function notifyBeaconEnquiry(lead: { domain: string; email: string | null }): Promise<void> {
  const token = process.env.BEACON_INGEST_TOKEN;
  if (!token) return;
  try {
    await fetch(BEACON_INGEST_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: lead.domain,
        email: lead.email ?? "",
        message: `Free SEO teardown requested for ${lead.domain}`,
      }),
    });
  } catch (err) {
    console.error("[free-teardown] beacon notify failed:", err);
  }
}
