// Orchestrates applying approved changes for the Webly git channel.
// WordPress-channel sites are handled by the pull-model plugin instead — this
// no-ops for them so the same call sites work regardless of channel.

import {
  getChange,
  getSiteFor,
  listChanges,
  setChangeStatus,
  type ChangeRow,
  type SiteRow,
} from "./console-db";
import { applyChangeWebly, pushPending, revertChangeWebly, withRepoLock } from "./webly-channel";

function isWeblyGit(site: SiteRow): boolean {
  return site.write_channel === "webly_git" && Boolean(site.git_repo_path);
}

/**
 * Apply every currently-approved change on a Webly-git site (push-now).
 * Each success flips the change to `published`. Returns per-change results.
 * No-op for WordPress-channel sites. Serialised per repo to avoid git races.
 */
export async function applyApprovedWebly(
  site: SiteRow,
): Promise<{ applied: number; results: { id: string; ok: boolean; ref?: string; error?: string }[] }> {
  if (!isWeblyGit(site)) return { applied: 0, results: [] };

  return withRepoLock(site.git_repo_path!, async () => {
    // Recover any commit that was made but never pushed on a prior run.
    if (site.git_push) await pushPending(site.git_repo_path!, site.git_branch);

    const approved = (await listChanges(site.id)).filter((c) => c.status === "approved");
    const results: { id: string; ok: boolean; ref?: string; error?: string }[] = [];
    let applied = 0;

    for (const change of approved) {
      const r = await applyChangeWebly(site, change);
      if (r.ok) {
        await setChangeStatus(site.id, change.id, "published");
        applied++;
      }
      results.push({ id: change.id, ok: r.ok, ref: r.ref, error: r.error });
    }
    return { applied, results };
  });
}

/** Revert a published change on a Webly-git site immediately (git commit). */
export async function revertPublishedWebly(
  site: SiteRow,
  change: ChangeRow,
): Promise<{ ok: boolean; ref?: string; error?: string }> {
  if (!isWeblyGit(site)) return { ok: false, error: "Not a Webly-git site" };
  const r = await revertChangeWebly(site, change);
  if (r.ok) await setChangeStatus(site.id, change.id, "reverted");
  return r;
}

/** Convenience for routes that only have ids. */
export async function applyApprovedForOperator(userId: string, siteId: string) {
  const site = await getSiteFor(userId, siteId);
  if (!site) return { applied: 0, results: [] };
  return applyApprovedWebly(site);
}

export { getChange, isWeblyGit };
