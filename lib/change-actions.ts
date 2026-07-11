// Shared change-lifecycle logic for the operator console and the client portal.
// For webly_git sites the applier runs in-process (push-now): approve → commit →
// published; revert → commit → reverted. WordPress sites keep the pull-model
// (approved waits for the plugin; revert → revert_requested).

import {
  getSettings,
  setChangeStatus,
  updateSettings,
  type ChangeRow,
  type SiteRow,
} from "./console-db";
import { applyChangeWebly, pushPending, revertChangeWebly, withRepoLock } from "./webly-channel";

const isWeblyGit = (s: SiteRow) => s.write_channel === "webly_git" && Boolean(s.git_repo_path);

export interface ActionResult {
  ok: true;
  status: string;
  ref?: string;
}
export interface ActionError {
  ok: false;
  status: number;
  error: string;
}

export async function handleChangeAction(
  site: SiteRow,
  change: ChangeRow,
  action: unknown,
): Promise<ActionResult | ActionError> {
  if (action === "approve") {
    if (change.status !== "pending") {
      return { ok: false, status: 409, error: `Can't approve a ${change.status} change` };
    }
    if (isWeblyGit(site)) {
      // Push-now: apply to the repo and publish, or surface why it couldn't.
      // Serialised per repo so concurrent approvals can't race on git.
      const r = await withRepoLock(site.git_repo_path!, async () => {
        if (site.git_push) await pushPending(site.git_repo_path!, site.git_branch);
        return applyChangeWebly(site, change);
      });
      if (!r.ok) return { ok: false, status: 502, error: r.error ?? "Apply failed" };
      await setChangeStatus(site.id, change.id, "published");
      return { ok: true, status: "published", ref: r.ref };
    }
    await setChangeStatus(site.id, change.id, "approved");
    return { ok: true, status: "approved" };
  }

  if (action === "revert") {
    if (change.status !== "published" && change.status !== "approved") {
      return { ok: false, status: 409, error: `Can't revert a ${change.status} change` };
    }
    let status: string;
    if (change.status === "approved") {
      status = "reverted"; // never applied — just withdraw
      await setChangeStatus(site.id, change.id, "reverted");
    } else if (isWeblyGit(site)) {
      const r = await withRepoLock(site.git_repo_path!, () => revertChangeWebly(site, change));
      if (!r.ok) return { ok: false, status: 502, error: r.error ?? "Revert failed" };
      await setChangeStatus(site.id, change.id, "reverted");
      status = "reverted";
    } else {
      status = "revert_requested"; // WordPress plugin will restore it
      await setChangeStatus(site.id, change.id, "revert_requested");
    }
    // Any revert while in auto mode trips the kill switch
    const settings = await getSettings(site.id);
    if (!settings.master_lock) await updateSettings(site.id, { auto_paused: true });
    return { ok: true, status };
  }

  if (action === "dismiss") {
    if (change.status !== "pending") {
      return { ok: false, status: 409, error: `Can't dismiss a ${change.status} change` };
    }
    await setChangeStatus(site.id, change.id, "reverted");
    return { ok: true, status: "reverted" };
  }

  return { ok: false, status: 400, error: "Unknown action" };
}
