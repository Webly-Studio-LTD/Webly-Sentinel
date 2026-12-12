"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DraftRow } from "@/lib/console-db";

export default function ContentPanel({
  siteId,
  initialDrafts,
  suggestedKeywords,
}: {
  siteId: string;
  initialDrafts: DraftRow[];
  suggestedKeywords: string[];
}) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<DraftRow[]>(initialDrafts);
  const [keyword, setKeyword] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [queueBusy, setQueueBusy] = useState<string | null>(null);

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    if (!keyword.trim() || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`/api/console/sites/${siteId}/drafts`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keyword: keyword.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Generation failed");
      setDrafts((d) => [data.draft, ...d]);
      setKeyword("");
      setOpen(data.draft.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function queue(draftId: string) {
    if (queueBusy) return;
    setQueueBusy(draftId);
    setError(null);
    try {
      const res = await fetch(`/api/console/sites/${siteId}/drafts/${draftId}/queue`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Queue failed");
      setDrafts((ds) =>
        ds.map((d) => (d.id === draftId ? { ...d, status: "queued", change_id: data.changeId } : d)),
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Queue failed");
    } finally {
      setQueueBusy(null);
    }
  }

  return (
    <div>
      <form onSubmit={generate} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="target keyword"
          className="w-full rounded-md border border-ink/15 bg-card px-4 py-3 font-mono text-sm text-ink placeholder:text-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        />
        <button
          type="submit"
          disabled={generating}
          className="shrink-0 rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-60"
        >
          {generating ? "Writing…" : "Generate draft"}
        </button>
      </form>

      {suggestedKeywords.length > 0 && (
        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            From the teardown:
          </span>
          {suggestedKeywords.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKeyword(k)}
              className="rounded-sm border border-signal/30 px-2 py-0.5 font-mono text-[11px] text-signal transition-colors hover:border-signal"
            >
              {k}
            </button>
          ))}
        </div>
      )}

      {generating && (
        <p className="mt-3 animate-pulse font-mono text-xs text-muted" role="status">
          ▸ drafting in brand voice — can take up to 2 minutes…
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 font-mono text-xs text-warn">
          {error}
        </p>
      )}

      <ul className="mt-6 space-y-3">
        {drafts.map((d) => (
          <li key={d.id} className="rounded-lg border border-hairline bg-card shadow-sm">
            <div className="flex w-full items-start justify-between gap-4 px-5 py-4">
              <button
                type="button"
                onClick={() => setOpen(open === d.id ? null : d.id)}
                className="min-w-0 text-left"
              >
                <p className="font-display text-base font-medium leading-snug">{d.title}</p>
                <p className="mt-1 font-mono text-xs text-muted">→ {d.target_keyword}</p>
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] ${
                    d.status === "queued" || d.status === "published"
                      ? "border-good/40 text-good"
                      : "border-signal/40 text-signal"
                  }`}
                >
                  {d.status}
                </span>
                {!d.change_id && (
                  <button
                    type="button"
                    disabled={queueBusy !== null}
                    onClick={() => queue(d.id)}
                    className="rounded-md border border-ink/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-ink/70 transition-colors hover:border-ink/40 hover:text-ink disabled:opacity-50"
                  >
                    {queueBusy === d.id ? "…" : "Queue for WordPress"}
                  </button>
                )}
                {d.change_id && (
                  <Link
                    href={`/console/sites/${siteId}/approvals`}
                    className="font-mono text-[10px] uppercase tracking-[0.15em] text-signal"
                  >
                    In approvals →
                  </Link>
                )}
              </div>
            </div>
            {open === d.id && (
              <div className="border-t border-hairline px-5 py-4">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  Meta description
                </p>
                <p className="mt-1 text-sm text-ink/80">{d.meta_description}</p>
                <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  Body
                </p>
                <div className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink/80">
                  {d.body}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="mt-6 font-mono text-[10px] uppercase leading-relaxed tracking-[0.15em] text-muted">
        Queued articles land in WordPress as drafts via the plugin — hitting Publish inside WP is
        always a human act.
      </p>
    </div>
  );
}
