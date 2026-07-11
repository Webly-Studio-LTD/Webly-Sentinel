"use client";

import { useState } from "react";
import type { ActivityItem } from "@/lib/activity";

const CATEGORY_LABEL: Record<ActivityItem["category"], string> = {
  check: "On-page",
  seo: "SEO",
  link: "Link",
  content: "Content",
  performance: "Speed",
};

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export default function ActivityFeed({
  siteId,
  initialItems,
  apiBase,
}: {
  siteId: string;
  initialItems: ActivityItem[];
  apiBase: string; // "/api/console" | "/api/portal"
}) {
  const [items, setItems] = useState(initialItems);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const openCount = items.filter((i) => i.status !== "done").length;
  const doneCount = items.filter((i) => i.status === "done").length;

  async function recheck() {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(`${apiBase}/sites/${siteId}/tasks`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "recheck" }),
      });
      const data = await res.json();
      if (res.ok && data.activity) {
        setItems(data.activity);
        setNote(
          data.fetched === false
            ? "Couldn't reach the site to check — try again shortly."
            : `Checked the live site — ${data.completed} auto-completed.`,
        );
      } else if (data?.error) {
        setNote(data.error);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          {openCount} in progress · {doneCount} done
        </h2>
        <button
          type="button"
          onClick={recheck}
          disabled={busy}
          className="rounded-md border border-signal/40 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-signal transition-colors hover:border-signal disabled:opacity-50"
        >
          {busy ? "Checking…" : "Re-check now"}
        </button>
      </div>
      {note && <p className="mt-2 font-mono text-xs text-good">{note}</p>}

      {items.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-hairline px-6 py-10 text-center">
          <p className="text-sm text-muted">
            Nothing yet. As Sentinal proposes fixes and publishes content, it all shows up here.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {items.map((it) => {
            const done = it.status === "done";
            return (
              <li
                key={it.id}
                className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-sm ${
                  done ? "border-hairline bg-card/60" : "border-hairline bg-card"
                }`}
              >
                <span
                  aria-hidden
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-[11px] ${
                    done
                      ? "border-good bg-good/10 text-good"
                      : it.status === "in_progress"
                        ? "border-signal text-signal"
                        : "border-hairline text-muted"
                  }`}
                  title={done ? "Completed" : it.status === "in_progress" ? "In progress" : "To do"}
                >
                  {done ? "✓" : it.status === "in_progress" ? "◐" : "•"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${done ? "text-muted line-through" : "text-ink"}`}>
                    {it.title}
                  </p>
                  {it.detail && !done && <p className="mt-0.5 text-xs text-muted">{it.detail}</p>}
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-muted">
                      {CATEGORY_LABEL[it.category]}
                    </span>
                    {it.auto && !done && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-signal">
                        {it.category === "check" || it.category === "performance"
                          ? "auto-detected"
                          : "auto"}
                      </span>
                    )}
                    {done && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-good">
                        done{it.doneAt ? ` ${fmtDate(it.doneAt)}` : ""}
                      </span>
                    )}
                    {it.status === "in_progress" && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-signal">
                        publishing
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
