"use client";

import { useState } from "react";
import type { TaskRow } from "@/lib/console-db";

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export default function TaskList({
  siteId,
  initialTasks,
  apiBase, // "/api/console" | "/api/portal"
  allowAdd = false,
}: {
  siteId: string;
  initialTasks: TaskRow[];
  apiBase: string;
  allowAdd?: boolean;
}) {
  const [tasks, setTasks] = useState(initialTasks);
  const [newTitle, setNewTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = tasks.filter((t) => t.status === "open");
  const done = tasks.filter((t) => t.status === "done");

  async function call(body: Record<string, unknown>, onDone?: (d: Record<string, unknown>) => void) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/sites/${siteId}/tasks`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Failed");
      if (data.tasks) setTasks(data.tasks);
      onDone?.(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  function recheck() {
    setNote(null);
    call({ action: "recheck" }, (d) => {
      if (d.fetched === false) setNote("Couldn't reach the site to check — try again shortly.");
      else
        setNote(
          `Checked the live site — ${d.completed} auto-completed, ${d.open} still open.`,
        );
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          Tasks · {open.length} open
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
      {error && <p className="mt-2 font-mono text-xs text-warn">{error}</p>}

      {open.length === 0 && done.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-hairline px-6 py-10 text-center">
          <p className="text-sm text-muted">
            No tasks yet. Hit “Re-check now” to scan the site for on-page SEO to-dos.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {[...open, ...done].map((t) => {
            const isDone = t.status === "done";
            return (
              <li
                key={t.id}
                className="flex items-start gap-3 rounded-lg border border-hairline bg-card px-4 py-3 shadow-sm"
              >
                <button
                  type="button"
                  aria-label={isDone ? "Mark open" : "Mark done"}
                  disabled={busy || t.auto} // auto tasks are ticked by the checker, not by hand
                  onClick={() =>
                    call({ action: "toggle", taskId: t.id, status: isDone ? "open" : "done" })
                  }
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border font-mono text-[11px] ${
                    isDone
                      ? "border-good bg-good/10 text-good"
                      : "border-hairline text-transparent hover:border-signal"
                  } ${t.auto ? "cursor-default" : ""}`}
                  title={t.auto ? "Auto-detected — completes itself when fixed" : undefined}
                >
                  {isDone ? "✓" : "•"}
                </button>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm ${isDone ? "text-muted line-through" : "text-ink"}`}>
                    {t.title}
                  </p>
                  {t.detail && !isDone && (
                    <p className="mt-0.5 text-xs text-muted">{t.detail}</p>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {t.auto && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-signal">
                        auto-detected
                      </span>
                    )}
                    {isDone && t.done_at && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-good">
                        done {fmtDate(t.done_at)}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {allowAdd && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newTitle.trim()) return;
            call({ action: "add", title: newTitle.trim() }, () => setNewTitle(""));
          }}
          className="mt-4 flex gap-2"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a manual task…"
            className="w-full rounded-md border border-ink/15 bg-card px-3 py-2 text-sm text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
          />
          <button
            type="submit"
            disabled={busy}
            className="shrink-0 rounded-md border border-hairline px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-ink disabled:opacity-50"
          >
            Add
          </button>
        </form>
      )}
    </div>
  );
}
