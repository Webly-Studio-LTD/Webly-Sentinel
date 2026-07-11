// The unified task feed: everything Sentinal can do for a site, in one list.
// Merges auto on-page checks (sentinal_tasks) with every change it makes
// (sentinal_changes: SEO fixes, internal links, blog posts). Open items on top,
// completed items sink to the bottom (most-recently-done first).

import { listChanges, listTasks, type ChangeRow, type TaskRow } from "./console-db";

export type ActivityCategory = "check" | "seo" | "link" | "content" | "performance";
export type ActivityStatus = "open" | "in_progress" | "done";

export interface ActivityItem {
  id: string;
  category: ActivityCategory;
  title: string;
  detail?: string;
  status: ActivityStatus;
  doneAt: string | null;
  auto: boolean; // completion detected automatically (checks) or on publish (changes)
  source: "task" | "change";
}

function changeTitle(c: ChangeRow): string {
  const where = c.target && c.target !== "/" ? c.target : "homepage";
  switch (c.kind) {
    case "title":
      return `Improve the ${where} page title`;
    case "meta":
      return `Improve the ${where} meta description`;
    case "link":
      return `Add an internal link on ${where}`;
    case "content": {
      const t = (c.after as Record<string, unknown> | null)?.title;
      return `Publish article: ${typeof t === "string" ? t : "new blog post"}`;
    }
    default:
      return "Site improvement";
  }
}

function changeStatus(c: ChangeRow): ActivityStatus | null {
  switch (c.status) {
    case "pending":
      return "open";
    case "approved":
    case "revert_requested":
      return "in_progress";
    case "published":
      return "done";
    case "reverted":
      return null; // withdrawn — don't surface in the feed
    default:
      return null;
  }
}

export async function buildActivity(siteId: string): Promise<ActivityItem[]> {
  const [tasks, changes] = await Promise.all([listTasks(siteId), listChanges(siteId)]);

  const fromTasks: ActivityItem[] = (tasks as TaskRow[]).map((t) => ({
    id: `task:${t.id}`,
    category: t.kind.startsWith("perf:") ? "performance" : "check",
    title: t.title,
    detail: t.detail ?? undefined,
    status: t.status === "done" ? "done" : "open",
    doneAt: t.done_at,
    auto: t.auto,
    source: "task",
  }));

  const fromChanges: ActivityItem[] = [];
  for (const c of changes) {
    const status = changeStatus(c);
    if (!status) continue;
    fromChanges.push({
      id: `change:${c.id}`,
      category: c.kind === "content" ? "content" : c.kind === "link" ? "link" : "seo",
      title: changeTitle(c),
      detail: c.diff?.label ?? undefined,
      status,
      doneAt: c.published_at,
      auto: c.source === "auto",
      source: "change",
    });
  }

  const items = [...fromTasks, ...fromChanges];

  // Open/in-progress on top (by nothing in particular), done sink to the bottom
  // sorted newest-completed first.
  const rank = (s: ActivityStatus) => (s === "done" ? 1 : 0);
  items.sort((a, b) => {
    if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
    if (a.status === "done" && b.status === "done") {
      return (b.doneAt ?? "").localeCompare(a.doneAt ?? "");
    }
    // both open-ish: in_progress before open (they're actively happening)
    const w = (s: ActivityStatus) => (s === "in_progress" ? 0 : 1);
    return w(a.status) - w(b.status);
  });

  return items;
}
