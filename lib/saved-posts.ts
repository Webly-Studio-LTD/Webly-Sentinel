// Posts written earlier and saved to go out on a set day (founders' call, 13 Dec
// 2026: three drafts from the old Supabase data, one a day). On that day the
// daily writer (runContentForSite) takes the saved post instead of writing a new
// one, and everything after that is the usual path: fact-check, one revision,
// the draft and its change, the 08:15 publish. So a site still gets one post a
// day, and a saved post the fact-check holds is held like any other.
//
// sentinel_saved_posts rows: { id, site_id, title, meta_description, body,
// target_keyword, publish_on (YYYY-MM-DD, UTC), status: "waiting" | "used",
// source, used_at, created_at }.

import type { SupabaseClient } from "@supabase/supabase-js";
import { fileDb } from "./store/file-db";

export interface SavedPost {
  id: string;
  site_id: string;
  title: string;
  meta_description: string;
  body: string;
  target_keyword: string;
  publish_on: string;
  status: "waiting" | "used";
  source: string | null;
  used_at: string | null;
  created_at: string;
}

const TABLE = "sentinel_saved_posts";
const svc = () => fileDb() as unknown as SupabaseClient;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function listSavedPosts(siteId: string): Promise<SavedPost[]> {
  const { data, error } = await svc().from(TABLE).select("*").eq("site_id", siteId);
  if (error) throw new Error(`listSavedPosts: ${error.message}`);
  return (data as SavedPost[]) ?? [];
}

/** The saved post due on or before `day` (UTC) that has waited longest, if any. */
export async function savedPostDue(siteId: string, day = new Date()): Promise<SavedPost | null> {
  const today = day.toISOString().slice(0, 10);
  const due = (await listSavedPosts(siteId))
    .filter((p) => p.status === "waiting" && DAY.test(p.publish_on) && p.publish_on <= today)
    .sort((a, b) => a.publish_on.localeCompare(b.publish_on) || a.created_at.localeCompare(b.created_at));
  return due[0] ?? null;
}

/** Taken by a day's run: it isn't offered again, whatever the fact-check says. */
export async function markSavedPostUsed(siteId: string, id: string): Promise<void> {
  const { error } = await svc().from(TABLE).update({ status: "used", used_at: new Date().toISOString() }).eq("id", id).eq("site_id", siteId);
  if (error) throw new Error(`markSavedPostUsed: ${error.message}`);
}

export interface NewSavedPost {
  siteId: string;
  title: string;
  metaDescription: string;
  body: string;
  keyword: string;
  publishOn: string;
  source?: string;
}

export async function savePost(p: NewSavedPost): Promise<SavedPost> {
  if (!DAY.test(p.publishOn) || Number.isNaN(Date.parse(`${p.publishOn}T00:00:00Z`))) throw new Error(`publish day must be YYYY-MM-DD, not "${p.publishOn}"`);
  for (const [k, v] of Object.entries({ title: p.title, metaDescription: p.metaDescription, body: p.body, keyword: p.keyword })) {
    if (typeof v !== "string" || !v.trim()) throw new Error(`the saved post has no ${k}`);
  }
  const { data, error } = await svc()
    .from(TABLE)
    .insert({
      site_id: p.siteId, title: p.title.trim(), meta_description: p.metaDescription.trim(), body: p.body.trim(), target_keyword: p.keyword.trim(),
      publish_on: p.publishOn, status: "waiting", source: p.source ?? null, used_at: null,
    })
    .select("*")
    .single();
  if (error) throw new Error(`savePost: ${error.message}`);
  return data as SavedPost;
}
