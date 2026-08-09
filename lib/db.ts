// Server-side only — uses the service role key, which bypasses RLS.
// Never import from a client component.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Teardown } from "./types";

const TABLE = "sentinel_teardowns";

export interface TeardownRow {
  id: string;
  domain: string;
  opportunity_score: number;
  est_monthly_traffic_uplift: number;
  fetch_failed: boolean;
  created_at: string;
  client_id: string | null; // set when the teardown belongs to a Webly customer
}

let client: SupabaseClient | null = null;

/** Null when SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY aren't configured — callers degrade gracefully. */
function db(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: false },
      // Next.js patches global fetch with a cache — DB reads must never be cached
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
  }
  return client;
}

export function isDbConfigured(): boolean {
  return db() !== null;
}

/** Persist a teardown; returns the new row id, or null when storage isn't configured. */
export async function saveTeardown(t: Teardown, clientId?: string): Promise<string | null> {
  const c = db();
  if (!c) return null;
  const { data, error } = await c
    .from(TABLE)
    .insert({
      domain: t.domain,
      report: t,
      opportunity_score: t.opportunityScore,
      est_monthly_traffic_uplift: t.estMonthlyTrafficUplift,
      fetch_failed: t.fetchFailed ?? false,
      client_id: clientId ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Failed to save teardown: ${error.message}`);
  return data.id as string;
}

/** Capture a free-audit lead (domain + optional email). Best-effort: returns
 * the new id, or null if storage isn't configured. */
export async function insertLead(lead: {
  domain: string;
  email?: string | null;
  source?: string;
  teardownId?: string | null;
}): Promise<string | null> {
  const c = db();
  if (!c) return null;
  const { data, error } = await c
    .from("sentinel_leads")
    .insert({
      domain: lead.domain,
      email: lead.email ?? null,
      source: lead.source ?? "web-ly-free-audit",
      teardown_id: lead.teardownId ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Failed to save lead: ${error.message}`);
  return data.id as string;
}

/** Link a captured lead to the teardown it produced (best-effort). */
export async function linkLeadTeardown(leadId: string, teardownId: string): Promise<void> {
  const c = db();
  if (!c) return;
  await c.from("sentinel_leads").update({ teardown_id: teardownId }).eq("id", leadId);
}

/** How many leads for this domain since `sinceIso` — used to dedup/rate-limit. */
export async function leadCountForDomainSince(domain: string, sinceIso: string): Promise<number> {
  const c = db();
  if (!c) return 0;
  const { count, error } = await c
    .from("sentinel_leads")
    .select("id", { count: "exact", head: true })
    .eq("domain", domain)
    .gte("created_at", sinceIso);
  if (error) return 0;
  return count ?? 0;
}

export async function listTeardowns(): Promise<TeardownRow[]> {
  const c = db();
  if (!c) return [];
  const { data, error } = await c
    .from(TABLE)
    .select(
      "id, domain, opportunity_score, est_monthly_traffic_uplift, fetch_failed, created_at, client_id",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`Failed to list teardowns: ${error.message}`);
  return (data ?? []) as TeardownRow[];
}

export async function getTeardown(
  id: string,
): Promise<{ report: Teardown; created_at: string } | null> {
  const c = db();
  if (!c) return null;
  const { data, error } = await c
    .from(TABLE)
    .select("report, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to load teardown: ${error.message}`);
  if (!data) return null;
  return { report: data.report as Teardown, created_at: data.created_at as string };
}

export async function deleteTeardown(id: string): Promise<void> {
  const c = db();
  if (!c) return;
  const { error } = await c.from(TABLE).delete().eq("id", id);
  if (error) throw new Error(`Failed to delete teardown: ${error.message}`);
}
