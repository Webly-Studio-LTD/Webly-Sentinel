// Client-portal access guards. A client is any signed-in Supabase user who has
// been granted a site via sentinal_site_clients (operator grants it in the console).

import { notFound, redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { clientCanAccess, type SiteRow } from "./console-db";
import { currentUser } from "./supabase/server";

export async function requireClient(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect("/portal/login");
  return user;
}

export async function requireClientSite(siteId: string): Promise<{ user: User; site: SiteRow }> {
  const user = await requireClient();
  const site = await clientCanAccess(user.id, siteId);
  if (!site) notFound();
  return { user, site };
}
