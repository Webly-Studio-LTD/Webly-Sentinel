// Shared task operations used by both console and portal routes.

import { fetchAudit, runChecks } from "./audit";
import { reconcileAutoTasks } from "./console-db";

/** Re-scrape the site and auto-resolve/create auto tasks. Returns the tally. */
export async function recheckTasks(
  siteId: string,
  siteUrl: string,
): Promise<{ completed: number; open: number; fetched: boolean }> {
  const audit = await fetchAudit(siteUrl);
  if (!audit) return { completed: 0, open: 0, fetched: false };
  const checks = runChecks(audit);
  const { completed, open } = await reconcileAutoTasks(siteId, checks);
  return { completed, open, fetched: true };
}
