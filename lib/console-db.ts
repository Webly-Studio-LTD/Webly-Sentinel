// Console data layer. EVERY read/write must be scoped by the operator's user id
// or a site the operator owns. Server-side only.

import type { SupabaseClient } from "@supabase/supabase-js";
import { fileDb } from "./store/file-db";
import type { Teardown } from "./types";

// Sentinel's data moved out of Supabase into files kept on GitHub (lib/store,
// 29 Nov 2026). The file store answers the same calls, so nothing below changed.
function svc(): SupabaseClient {
  return fileDb() as unknown as SupabaseClient;
}

export interface SiteRow {
  id: string;
  user_id: string;
  url: string;
  property_string: string | null;
  gsc_connected: boolean;
  wp_connected: boolean;
  platform_detected: string | null;
  plugin_token: string;
  write_channel: "wordpress" | "webly_git";
  git_repo_path: string | null;
  git_push: boolean; // true = push after commit → deploy host publishes to the live domain
  git_branch: string;
  content_schedule: ContentSchedule;
  created_at: string;
}

export interface SettingsRow {
  site_id: string;
  master_lock: boolean;
  pro_view: boolean;
  auto_paused: boolean;
}

export interface ChangeRow {
  id: string;
  site_id: string;
  kind: "meta" | "title" | "link" | "content" | "llms_txt";
  status: "pending" | "approved" | "published" | "revert_requested" | "reverted";
  target: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  diff: { removed: string; added: string; label: string } | null;
  source: "manual" | "auto";
  created_at: string;
  approved_at: string | null;
  published_at: string | null;
  reverted_at: string | null;
}

export interface DraftRow {
  id: string;
  site_id: string;
  change_id: string | null;
  title: string;
  body: string;
  meta_description: string | null;
  target_keyword: string;
  status: string;
  wp_draft_id: string | null;
  created_at: string;
}

export interface BrandRow {
  site_id: string;
  summary: string | null;
  positioning: string | null;
  audience: string | null;
  tone: string | null;
  focus_keywords: string[];
}

function fail(op: string, error: { message: string } | null): never {
  throw new Error(`${op} failed: ${error?.message ?? "unknown"}`);
}

// ── Sites ───────────────────────────────────────────────────────────────

export async function listSitesFor(userId: string): Promise<SiteRow[]> {
  const { data, error } = await svc()
    .from("sentinel_sites")
    .select("*")
    .eq("user_id", userId)
    .order("created_at");
  if (error) fail("listSites", error);
  return data as SiteRow[];
}

export async function getSiteFor(userId: string, siteId: string): Promise<SiteRow | null> {
  const { data, error } = await svc()
    .from("sentinel_sites")
    .select("*")
    .eq("id", siteId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) fail("getSite", error);
  return (data as SiteRow) ?? null;
}

export async function createSite(userId: string, url: string): Promise<SiteRow> {
  const { data, error } = await svc()
    .from("sentinel_sites")
    .insert({ user_id: userId, url })
    .select("*")
    .single();
  if (error) fail("createSite", error);
  // settings row exists from birth
  await svc().from("sentinel_settings").insert({ site_id: (data as SiteRow).id });
  return data as SiteRow;
}

export async function updateSite(
  siteId: string,
  patch: Partial<
    Pick<
      SiteRow,
      | "property_string"
      | "gsc_connected"
      | "wp_connected"
      | "platform_detected"
      | "write_channel"
      | "git_repo_path"
      | "git_push"
      | "git_branch"
      | "content_schedule"
    >
  >,
): Promise<void> {
  const { error } = await svc().from("sentinel_sites").update(patch).eq("id", siteId);
  if (error) fail("updateSite", error);
}

// ── Teardowns (site-scoped) ─────────────────────────────────────────────

export async function saveSiteTeardown(siteId: string, t: Teardown): Promise<string> {
  const { data, error } = await svc()
    .from("sentinel_teardowns")
    .insert({
      domain: t.domain,
      report: t,
      opportunity_score: t.opportunityScore,
      est_monthly_traffic_uplift: t.estMonthlyTrafficUplift,
      fetch_failed: t.fetchFailed ?? false,
      site_id: siteId,
    })
    .select("id")
    .single();
  if (error) fail("saveSiteTeardown", error);
  return data.id as string;
}

export async function latestSiteTeardown(
  siteId: string,
): Promise<{ id: string; report: Teardown; created_at: string } | null> {
  const { data, error } = await svc()
    .from("sentinel_teardowns")
    .select("id, report, created_at")
    .eq("site_id", siteId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail("latestSiteTeardown", error);
  return data as { id: string; report: Teardown; created_at: string } | null;
}

// ── Brand ───────────────────────────────────────────────────────────────

export async function upsertBrand(siteId: string, brand: Partial<Omit<BrandRow, "site_id">>) {
  const { error } = await svc()
    .from("sentinel_brand")
    .upsert({ site_id: siteId, ...brand, updated_at: new Date().toISOString() });
  if (error) fail("upsertBrand", error);
}

export async function getBrand(siteId: string): Promise<BrandRow | null> {
  const { data, error } = await svc()
    .from("sentinel_brand")
    .select("site_id, summary, positioning, audience, tone, focus_keywords")
    .eq("site_id", siteId)
    .maybeSingle();
  if (error) fail("getBrand", error);
  return (data as BrandRow) ?? null;
}

// ── Settings ────────────────────────────────────────────────────────────

export async function getSettings(siteId: string): Promise<SettingsRow> {
  const { data, error } = await svc()
    .from("sentinel_settings")
    .select("site_id, master_lock, pro_view, auto_paused")
    .eq("site_id", siteId)
    .maybeSingle();
  if (error) fail("getSettings", error);
  if (data) return data as SettingsRow;
  const { data: created, error: insErr } = await svc()
    .from("sentinel_settings")
    .insert({ site_id: siteId })
    .select("site_id, master_lock, pro_view, auto_paused")
    .single();
  if (insErr) fail("getSettings:insert", insErr);
  return created as SettingsRow;
}

export async function updateSettings(
  siteId: string,
  patch: Partial<Pick<SettingsRow, "master_lock" | "pro_view" | "auto_paused">>,
): Promise<void> {
  const { error } = await svc()
    .from("sentinel_settings")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("site_id", siteId);
  if (error) fail("updateSettings", error);
}

// ── Issues ──────────────────────────────────────────────────────────────

export async function insertIssues(
  siteId: string,
  issues: { type: string; severity?: string; detail: string }[],
): Promise<void> {
  if (!issues.length) return;
  const { error } = await svc()
    .from("sentinel_issues")
    .insert(issues.map((i) => ({ site_id: siteId, ...i })));
  if (error) fail("insertIssues", error);
}

export async function listIssues(siteId: string) {
  const { data, error } = await svc()
    .from("sentinel_issues")
    .select("*")
    .eq("site_id", siteId)
    .order("detected_at", { ascending: false });
  if (error) fail("listIssues", error);
  return data;
}

// ── GSC snapshots ───────────────────────────────────────────────────────

export async function upsertSnapshot(
  siteId: string,
  snap: {
    date: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
    top_queries: unknown;
  },
): Promise<void> {
  const { error } = await svc()
    .from("sentinel_gsc_snapshots")
    .upsert({ site_id: siteId, ...snap }, { onConflict: "site_id,date" });
  if (error) fail("upsertSnapshot", error);
}

// ── Changes (the write queue) ───────────────────────────────────────────

export async function insertChanges(
  siteId: string,
  changes: Array<
    Pick<ChangeRow, "kind" | "target" | "before" | "after" | "diff"> & {
      source?: "manual" | "auto";
      status?: "pending" | "approved";
    }
  >,
): Promise<number> {
  if (!changes.length) return 0;
  const { error, count } = await svc()
    .from("sentinel_changes")
    .insert(
      changes.map((c) => ({ site_id: siteId, source: "manual", ...c })),
      { count: "exact" },
    );
  if (error) fail("insertChanges", error);
  return count ?? changes.length;
}

export async function listChanges(siteId: string): Promise<ChangeRow[]> {
  const { data, error } = await svc()
    .from("sentinel_changes")
    .select("*")
    .eq("site_id", siteId)
    .order("created_at", { ascending: false });
  if (error) fail("listChanges", error);
  return data as ChangeRow[];
}

export async function getChange(siteId: string, changeId: string): Promise<ChangeRow | null> {
  const { data, error } = await svc()
    .from("sentinel_changes")
    .select("*")
    .eq("id", changeId)
    .eq("site_id", siteId)
    .maybeSingle();
  if (error) fail("getChange", error);
  return (data as ChangeRow) ?? null;
}

export async function setChangeStatus(
  siteId: string,
  changeId: string,
  status: ChangeRow["status"],
): Promise<void> {
  const stamp: Record<string, string> = {};
  if (status === "approved") stamp.approved_at = new Date().toISOString();
  if (status === "published") stamp.published_at = new Date().toISOString();
  if (status === "reverted") stamp.reverted_at = new Date().toISOString();
  const { error } = await svc()
    .from("sentinel_changes")
    .update({ status, ...stamp })
    .eq("id", changeId)
    .eq("site_id", siteId);
  if (error) fail("setChangeStatus", error);
  // The draft a post was written from says "published" once its change is, not
  // "queued" for ever (it used to stop at "queued", the step before).
  if (status === "published") {
    const { error: dErr } = await svc()
      .from("sentinel_drafts")
      .update({ status: "published" })
      .eq("change_id", changeId)
      .eq("site_id", siteId);
    if (dErr) fail("setChangeStatus draft", dErr);
  }
}

/** Count of changes approved/published in the last hour — the auto-mode kill switch input. */
export async function recentChangeCount(siteId: string): Promise<number> {
  const oneHourAgo = new Date(Date.now() - 3600_000).toISOString();
  const { count, error } = await svc()
    .from("sentinel_changes")
    .select("id", { count: "exact", head: true })
    .eq("site_id", siteId)
    .gte("approved_at", oneHourAgo);
  if (error) fail("recentChangeCount", error);
  return count ?? 0;
}

// ── Drafts ──────────────────────────────────────────────────────────────

export async function insertDraft(
  siteId: string,
  draft: Pick<DraftRow, "title" | "body" | "meta_description" | "target_keyword"> & {
    change_id?: string | null;
  },
): Promise<DraftRow> {
  const { data, error } = await svc()
    .from("sentinel_drafts")
    .insert({ site_id: siteId, ...draft })
    .select("*")
    .single();
  if (error) fail("insertDraft", error);
  return data as DraftRow;
}

export async function getDraft(siteId: string, draftId: string): Promise<DraftRow | null> {
  const { data, error } = await svc()
    .from("sentinel_drafts")
    .select("*")
    .eq("id", draftId)
    .eq("site_id", siteId)
    .maybeSingle();
  if (error) fail("getDraft", error);
  return (data as DraftRow) ?? null;
}

export async function updateDraft(
  siteId: string,
  draftId: string,
  patch: Partial<Pick<DraftRow, "status" | "change_id" | "wp_draft_id">>,
): Promise<void> {
  const { error } = await svc()
    .from("sentinel_drafts")
    .update(patch)
    .eq("id", draftId)
    .eq("site_id", siteId);
  if (error) fail("updateDraft", error);
}

export async function listSiteDrafts(siteId: string): Promise<DraftRow[]> {
  const { data, error } = await svc()
    .from("sentinel_drafts")
    .select("*")
    .eq("site_id", siteId)
    .order("created_at", { ascending: false });
  if (error) fail("listSiteDrafts", error);
  return data as DraftRow[];
}

// ── Tasks (auto-detected completion) ────────────────────────────────────

export interface TaskRow {
  id: string;
  site_id: string;
  kind: string;
  title: string;
  detail: string | null;
  status: "open" | "done";
  auto: boolean;
  evidence: Record<string, unknown> | null;
  created_at: string;
  done_at: string | null;
  last_checked_at: string | null;
}

export async function listTasks(siteId: string): Promise<TaskRow[]> {
  const { data, error } = await svc()
    .from("sentinel_tasks")
    .select("*")
    .eq("site_id", siteId)
    .order("status", { ascending: true }) // open before done
    .order("created_at", { ascending: true });
  if (error) fail("listTasks", error);
  return data as TaskRow[];
}

/**
 * Reconcile auto tasks against fresh check results:
 *  - failing check with no open task → create an open task
 *  - failing check with a done task → reopen it (regressed)
 *  - passing check with an open task → mark it done (auto-detected!)
 * Returns how many transitioned to done this run.
 */
export async function reconcileAutoTasks(
  siteId: string,
  checks: {
    kind: string;
    title: string;
    detail: string;
    passed: boolean;
    evidence: Record<string, unknown>;
  }[],
): Promise<{ completed: number; open: number }> {
  const now = new Date().toISOString();
  const existing = (await listTasks(siteId)).filter((t) => t.auto);
  const byKind = new Map(existing.map((t) => [t.kind, t]));
  let completed = 0;
  let open = 0;

  for (const c of checks) {
    const cur = byKind.get(c.kind);
    if (c.passed) {
      if (cur && cur.status === "open") {
        await svc()
          .from("sentinel_tasks")
          .update({ status: "done", done_at: now, last_checked_at: now, evidence: c.evidence })
          .eq("id", cur.id);
        completed++;
      } else if (cur) {
        await svc()
          .from("sentinel_tasks")
          .update({ last_checked_at: now, evidence: c.evidence })
          .eq("id", cur.id);
      }
      // passing + no task = nothing to track
    } else {
      open++;
      if (!cur) {
        await svc().from("sentinel_tasks").insert({
          site_id: siteId,
          kind: c.kind,
          title: c.title,
          detail: c.detail,
          auto: true,
          status: "open",
          evidence: c.evidence,
          last_checked_at: now,
        });
      } else {
        // reopen if it had regressed; always refresh evidence
        await svc()
          .from("sentinel_tasks")
          .update({
            status: "open",
            done_at: null,
            last_checked_at: now,
            evidence: c.evidence,
          })
          .eq("id", cur.id);
      }
    }
  }
  return { completed, open };
}

/**
 * Reconcile performance opportunities (from a PageSpeed run) into auto tasks.
 * Each opportunity above the savings threshold becomes an open task; when a
 * later run no longer reports it, the task auto-completes. Task kind is
 * `perf:<auditId>` so it's distinguishable in the activity feed.
 */
export async function reconcilePerfTasks(
  siteId: string,
  opportunities: { id: string; title: string; description: string; savingsMs: number }[],
  minSavingsMs = 150,
): Promise<{ open: number; completed: number }> {
  const now = new Date().toISOString();
  const current = new Map(
    opportunities.filter((o) => o.savingsMs >= minSavingsMs).map((o) => [`perf:${o.id}`, o]),
  );

  const { data: existing, error } = await svc()
    .from("sentinel_tasks")
    .select("*")
    .eq("site_id", siteId)
    .like("kind", "perf:%");
  if (error) fail("reconcilePerfTasks:list", error);
  const byKind = new Map((existing as TaskRow[]).map((t) => [t.kind, t]));

  let open = 0;
  let completed = 0;

  // Current opportunities → open tasks (create or keep/reopen)
  for (const [kind, opp] of Array.from(current)) {
    open++;
    const cur = byKind.get(kind);
    if (!cur) {
      await svc().from("sentinel_tasks").insert({
        site_id: siteId,
        kind,
        title: opp.title,
        detail: `${opp.description}`.slice(0, 400) || `Save ~${(opp.savingsMs / 1000).toFixed(1)}s`,
        auto: true,
        status: "open",
        evidence: { savingsMs: opp.savingsMs },
        last_checked_at: now,
      });
    } else {
      await svc()
        .from("sentinel_tasks")
        .update({
          status: "open",
          done_at: null,
          last_checked_at: now,
          evidence: { savingsMs: opp.savingsMs },
        })
        .eq("id", cur.id);
    }
  }

  // Previously-open perf tasks no longer reported → auto-complete
  for (const t of existing as TaskRow[]) {
    if (!current.has(t.kind) && t.status === "open") {
      await svc()
        .from("sentinel_tasks")
        .update({ status: "done", done_at: now, last_checked_at: now })
        .eq("id", t.id);
      completed++;
    }
  }

  return { open, completed };
}

export async function addManualTask(siteId: string, title: string): Promise<TaskRow> {
  const { data, error } = await svc()
    .from("sentinel_tasks")
    .insert({ site_id: siteId, kind: "manual", title, auto: false })
    .select("*")
    .single();
  if (error) fail("addManualTask", error);
  return data as TaskRow;
}

export async function setTaskStatus(
  siteId: string,
  taskId: string,
  status: "open" | "done",
): Promise<void> {
  const { error } = await svc()
    .from("sentinel_tasks")
    .update({ status, done_at: status === "done" ? new Date().toISOString() : null })
    .eq("id", taskId)
    .eq("site_id", siteId);
  if (error) fail("setTaskStatus", error);
}

// ── Plugin channel ──────────────────────────────────────────────────────

// ── Performance snapshots (PageSpeed / Lighthouse) ──────────────────────

export interface PerfRow {
  id: string;
  site_id: string;
  strategy: "mobile" | "desktop";
  performance: number | null;
  accessibility: number | null;
  best_practices: number | null;
  seo: number | null;
  metrics: Record<string, { value: number; display: string }> | null;
  field: Record<string, { percentile: number; category: string }> | null;
  opportunities: { id: string; title: string; description: string; savingsMs: number }[] | null;
  created_at: string;
}

export async function latestPerformance(
  siteId: string,
  strategy: "mobile" | "desktop" = "mobile",
): Promise<PerfRow | null> {
  const { data, error } = await svc()
    .from("sentinel_performance")
    .select("*")
    .eq("site_id", siteId)
    .eq("strategy", strategy)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail("latestPerformance", error);
  return (data as PerfRow) ?? null;
}

export async function savePerformance(
  siteId: string,
  p: {
    strategy: "mobile" | "desktop";
    performance: number | null;
    accessibility: number | null;
    bestPractices: number | null;
    seo: number | null;
    metrics: unknown;
    field: unknown;
    opportunities: unknown;
  },
): Promise<void> {
  const { error } = await svc().from("sentinel_performance").insert({
    site_id: siteId,
    strategy: p.strategy,
    performance: p.performance,
    accessibility: p.accessibility,
    best_practices: p.bestPractices,
    seo: p.seo,
    metrics: p.metrics,
    field: p.field,
    opportunities: p.opportunities,
  });
  if (error) fail("savePerformance", error);
}

// ── AI search visibility (GEO/AEO) ──────────────────────────────────────

export interface AiVisibilityPrompt {
  prompt: string;
  intent: string; // Awareness | Consideration | Evaluation | Research
  mentioned: boolean; // did the brand surface in the model's answer?
}

export interface AiVisibilityRow {
  id: string;
  site_id: string;
  visibility_score: number; // 0–100, share of prompts the brand appeared in
  prompts: AiVisibilityPrompt[];
  brands_mentioned: { name: string; count: number }[];
  top_sources: { domain: string; count: number }[];
  engine: string;
  created_at: string;
}

export async function latestAiVisibility(siteId: string): Promise<AiVisibilityRow | null> {
  const { data, error } = await svc()
    .from("sentinel_ai_visibility")
    .select("*")
    .eq("site_id", siteId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail("latestAiVisibility", error);
  return (data as AiVisibilityRow) ?? null;
}

export async function saveAiVisibility(
  siteId: string,
  v: {
    visibilityScore: number;
    prompts: AiVisibilityPrompt[];
    brandsMentioned: { name: string; count: number }[];
    topSources: { domain: string; count: number }[];
    engine: string;
  },
): Promise<void> {
  const { error } = await svc().from("sentinel_ai_visibility").insert({
    site_id: siteId,
    visibility_score: v.visibilityScore,
    prompts: v.prompts,
    brands_mentioned: v.brandsMentioned,
    top_sources: v.topSources,
    engine: v.engine,
  });
  if (error) fail("saveAiVisibility", error);
}

// ── Composite technical audit ───────────────────────────────────────────

export interface TechAuditIssue {
  key: string;
  title: string;
  detail: string;
  category: "seo" | "llm" | "files";
}

export interface TechAuditRow {
  id: string;
  site_id: string;
  health_score: number;
  seo_score: number;
  llm_score: number;
  pagespeed_score: number | null;
  files: { sitemap: boolean; robots: boolean; llms: boolean };
  issues: TechAuditIssue[];
  created_at: string;
}

export async function latestTechAudit(siteId: string): Promise<TechAuditRow | null> {
  const { data, error } = await svc()
    .from("sentinel_tech_audit")
    .select("*")
    .eq("site_id", siteId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail("latestTechAudit", error);
  return (data as TechAuditRow) ?? null;
}

export async function saveTechAudit(
  siteId: string,
  a: {
    healthScore: number;
    seoScore: number;
    llmScore: number;
    pagespeedScore: number | null;
    files: { sitemap: boolean; robots: boolean; llms: boolean };
    issues: TechAuditIssue[];
  },
): Promise<void> {
  const { error } = await svc().from("sentinel_tech_audit").insert({
    site_id: siteId,
    health_score: a.healthScore,
    seo_score: a.seoScore,
    llm_score: a.llmScore,
    pagespeed_score: a.pagespeedScore,
    files: a.files,
    issues: a.issues,
  });
  if (error) fail("saveTechAudit", error);
}

// ── Client portal access ────────────────────────────────────────────────

export async function listClientSites(userId: string): Promise<SiteRow[]> {
  const { data, error } = await svc()
    .from("sentinel_site_clients")
    .select("site:sentinel_sites(*)")
    .eq("user_id", userId);
  if (error) fail("listClientSites", error);
  return ((data ?? []) as unknown as { site: SiteRow }[]).map((r) => r.site).filter(Boolean);
}

export async function clientCanAccess(userId: string, siteId: string): Promise<SiteRow | null> {
  const { data, error } = await svc()
    .from("sentinel_site_clients")
    .select("site:sentinel_sites(*)")
    .eq("user_id", userId)
    .eq("site_id", siteId)
    .maybeSingle();
  if (error) fail("clientCanAccess", error);
  return ((data as unknown as { site: SiteRow } | null)?.site) ?? null;
}

export interface SiteClientRow {
  id: string;
  user_id: string;
  granted_at: string;
  email: string | null;
}

export async function listSiteClients(siteId: string): Promise<SiteClientRow[]> {
  const { data, error } = await svc()
    .from("sentinel_site_clients")
    .select("id, user_id, granted_at")
    .eq("site_id", siteId)
    .order("granted_at");
  if (error) fail("listSiteClients", error);
  const rows = (data ?? []) as Omit<SiteClientRow, "email">[];
  // Resolve emails from profiles for display
  const ids = rows.map((r) => r.user_id);
  const emails: Record<string, string> = {};
  if (ids.length) {
    const { data: profs } = await svc().from("profiles").select("id, email").in("id", ids);
    for (const p of (profs ?? []) as { id: string; email: string }[]) emails[p.id] = p.email;
  }
  return rows.map((r) => ({ ...r, email: emails[r.user_id] ?? null }));
}

/** Grant a client (by email → profile) access to a site. Returns null if no such profile. */
export async function grantClientAccessByEmail(
  siteId: string,
  email: string,
  grantedBy: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const { data: profile, error: pErr } = await svc()
    .from("profiles")
    .select("id")
    .ilike("email", email)
    .maybeSingle();
  if (pErr) fail("grantClientAccess:lookup", pErr);
  if (!profile) return { ok: false, reason: "No Webly account found with that email" };
  const { error } = await svc()
    .from("sentinel_site_clients")
    .upsert(
      { site_id: siteId, user_id: (profile as { id: string }).id, granted_by: grantedBy },
      { onConflict: "site_id,user_id" },
    );
  if (error) fail("grantClientAccess", error);
  return { ok: true };
}

export async function revokeClientAccess(siteId: string, accessId: string): Promise<void> {
  const { error } = await svc()
    .from("sentinel_site_clients")
    .delete()
    .eq("id", accessId)
    .eq("site_id", siteId);
  if (error) fail("revokeClientAccess", error);
}

/** Every site across all operators — used only by the cron recheck. */
export async function listAllSites(): Promise<Pick<SiteRow, "id" | "url">[]> {
  const { data, error } = await svc().from("sentinel_sites").select("id, url");
  if (error) fail("listAllSites", error);
  return data as Pick<SiteRow, "id" | "url">[];
}

/** Every site with all its fields, for health checks and Jarvis commands. */
export async function listAllSiteRows(): Promise<SiteRow[]> {
  const { data, error } = await svc().from("sentinel_sites").select("*");
  if (error) fail("listAllSiteRows", error);
  return data as SiteRow[];
}

/** How often a site gets a post: every day, Mondays, or Monday, Wednesday and Friday. */
export type ContentSchedule = "off" | "daily" | "weekly" | "mon_wed_fri";
export type Cadence = Exclude<ContentSchedule, "off">;
export const CADENCES: Cadence[] = ["daily", "weekly", "mon_wed_fri"];

/** The schedules due a post on this day (UTC). */
export function cadencesDue(day = new Date()): Cadence[] {
  const d = day.getUTCDay();
  return CADENCES.filter((c) => c === "daily" || (c === "weekly" && d === 1) || (c === "mon_wed_fri" && [1, 3, 5].includes(d)));
}

/** Sites opted into a content schedule (for the content cron). */
export async function listScheduledContentSites(cadence: Cadence): Promise<SiteRow[]> {
  const { data, error } = await svc()
    .from("sentinel_sites")
    .select("*")
    .eq("content_schedule", cadence);
  if (error) fail("listScheduledContentSites", error);
  return data as SiteRow[];
}

export async function getSiteByPluginToken(token: string): Promise<SiteRow | null> {
  const { data, error } = await svc()
    .from("sentinel_sites")
    .select("*")
    .eq("plugin_token", token)
    .maybeSingle();
  if (error) fail("getSiteByPluginToken", error);
  return (data as SiteRow) ?? null;
}

export async function listApprovedChanges(siteId: string): Promise<ChangeRow[]> {
  const { data, error } = await svc()
    .from("sentinel_changes")
    .select("*")
    .eq("site_id", siteId)
    .eq("status", "approved")
    .order("created_at")
    .limit(10); // blast-radius cap per poll
  if (error) fail("listApprovedChanges", error);
  return data as ChangeRow[];
}

export async function listRevertRequested(siteId: string): Promise<ChangeRow[]> {
  const { data, error } = await svc()
    .from("sentinel_changes")
    .select("*")
    .eq("site_id", siteId)
    .eq("status", "revert_requested")
    .order("created_at")
    .limit(10);
  if (error) fail("listRevertRequested", error);
  return data as ChangeRow[];
}
