"use client";

import { useState } from "react";
import type { AiVisibilityRow } from "@/lib/console-db";

function scoreColor(v: number): string {
  if (v >= 60) return "rgb(var(--c-good))";
  if (v >= 30) return "rgb(var(--c-warn))";
  return "rgb(var(--c-bad))";
}

function ScoreRing({ value }: { value: number }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  const color = scoreColor(value);
  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 96 96" className="h-28 w-28 -rotate-90">
        <circle cx="48" cy="48" r={r} fill="none" stroke="rgb(var(--c-hairline))" strokeWidth="7" />
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-2xl font-semibold" style={{ color }}>
          {value}%
        </span>
        <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-muted">visible</span>
      </div>
    </div>
  );
}

const INTENT_COLOR: Record<string, string> = {
  Awareness: "var(--c-muted)",
  Consideration: "rgb(var(--c-signal))",
  Evaluation: "rgb(var(--c-warn))",
  Research: "rgb(var(--c-good))",
};

export default function AiVisibilityPanel({
  siteId,
  initial,
  apiBase,
  siteUrl,
}: {
  siteId: string;
  initial: AiVisibilityRow | null;
  apiBase: string;
  siteUrl: string;
}) {
  const [data, setData] = useState<AiVisibilityRow | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/sites/${siteId}/ai-visibility`, { method: "POST" });
      const d = await res.json();
      if (!res.ok) throw new Error(d?.error ?? "AI visibility run failed");
      setData(d.latest);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI visibility run failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-sm text-muted">
          How often an AI assistant surfaces your brand when customers ask buying questions —
          measured against Claude&apos;s knowledge, the same signal ChatGPT and Perplexity draw on.
        </p>
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="shrink-0 rounded-md bg-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel disabled:opacity-60"
        >
          {busy ? "Analysing… (~20s)" : data ? "Re-run" : "Run analysis"}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-md border border-warn/50 bg-warn/5 px-4 py-3 font-mono text-xs text-ink"
        >
          <span className="mr-3 uppercase tracking-[0.2em] text-warn">AI Search</span>
          {error}
        </div>
      )}

      {!data && !busy && !error && (
        <div className="mt-6 rounded-lg border border-dashed border-hairline px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">No analysis yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Run an analysis to see whether AI search engines recommend {siteUrl} when buyers ask.
          </p>
        </div>
      )}

      {data && (
        <>
          <section className="mt-6 flex flex-wrap items-center gap-6 rounded-lg border border-hairline bg-card px-6 py-6 shadow-sm">
            <ScoreRing value={data.visibility_score} />
            <div className="min-w-[12rem] flex-1">
              <h2 className="font-display text-lg font-semibold tracking-tight">AI Visibility Score</h2>
              <p className="mt-1 text-sm text-muted">
                Your brand appeared in{" "}
                <span className="font-semibold text-ink">
                  {data.prompts.filter((p) => p.mentioned).length} of {data.prompts.length}
                </span>{" "}
                buyer questions we tested.
              </p>
              <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
                {data.engine} · {new Date(data.created_at).toLocaleString("en-GB")}
              </p>
            </div>
          </section>

          <section className="mt-6">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
              Prompts tested
            </h2>
            <ul className="mt-3 space-y-2">
              {data.prompts.map((p, i) => (
                <li
                  key={i}
                  className="flex items-start justify-between gap-4 rounded-lg border border-hairline bg-card px-4 py-3 shadow-sm"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-ink">{p.prompt}</p>
                    <span
                      className="mt-1 inline-block font-mono text-[9px] uppercase tracking-[0.15em]"
                      style={{ color: INTENT_COLOR[p.intent] ?? "var(--c-muted)" }}
                    >
                      {p.intent}
                    </span>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em]"
                    style={{
                      color: p.mentioned ? "rgb(var(--c-good))" : "var(--c-muted)",
                      background: p.mentioned ? "rgb(var(--c-good) / 0.1)" : "transparent",
                      border: p.mentioned ? "none" : "1px solid rgb(var(--c-hairline))",
                    }}
                  >
                    {p.mentioned ? "✓ Cited" : "Not cited"}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
            {data.brands_mentioned.length > 0 && (
              <section>
                <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
                  Brands the AI names instead
                </h2>
                <ul className="mt-3 space-y-1.5">
                  {data.brands_mentioned.map((b) => (
                    <li
                      key={b.name}
                      className="flex items-center justify-between rounded-md border border-hairline bg-card px-3 py-2 text-sm shadow-sm"
                    >
                      <span className="truncate text-ink">{b.name}</span>
                      <span className="ml-3 shrink-0 font-mono text-xs text-muted">{b.count}×</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {data.top_sources.length > 0 && (
              <section>
                <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
                  Sources the AI cites
                </h2>
                <ul className="mt-3 space-y-1.5">
                  {data.top_sources.map((s) => (
                    <li
                      key={s.domain}
                      className="flex items-center justify-between rounded-md border border-hairline bg-card px-3 py-2 text-sm shadow-sm"
                    >
                      <span className="truncate text-ink">{s.domain}</span>
                      <span className="ml-3 shrink-0 font-mono text-xs text-muted">{s.count}×</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
