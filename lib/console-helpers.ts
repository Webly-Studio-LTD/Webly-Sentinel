// Small server-side helpers shared by console pages and routes.

import { notFound, redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getSiteFor, type SiteRow } from "./console-db";
import { currentUser } from "./supabase/server";

export async function requireOperator(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/console/login");
  return user;
}

export async function requireSite(siteId: string): Promise<{ user: User; site: SiteRow }> {
  const user = await requireOperator();
  const site = await getSiteFor(user.id, siteId);
  if (!site) notFound();
  return { user, site };
}
