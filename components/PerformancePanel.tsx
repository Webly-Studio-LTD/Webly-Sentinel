"use client";

import { useState } from "react";
import type { PerfRow } from "@/lib/console-db";

function scoreColor(v: number | null): string {
  if (v == null) return "var(--c-muted)";
  if (v >= 90) return "rgb(var(--c-good))";
  if (v >= 50) return "rgb(var(--c-warn))";
  return "rgb(var(--c-bad))";
}

function Ring({ label, value }: { label: string; value: number | null }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = value == null ? 0 : value / 100;
  const color = scoreColor(value);
  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="rgb(var(--c-hairline))" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <div className="text-center">
        <span className="font-mono text-lg font-semibold" style={{ color }}>
          {value ?? "—"}
        </span>
        <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-muted">{label}</p>
      </div>
    </div>
  );
}

const CWV_LABEL: Record<string, string> = {
  LARGEST_CONTENTFUL_PAINT_MS: "Largest Contentful Paint",
  CUMULATIVE_LAYOUT_SHIFT_SCORE: "Layout Shift",
  INTERACTION_TO_NEXT_PAINT: "Interaction (INP)",
  FIRST_CONTENTFUL_PAINT_MS: "First Contentful Paint",
  EXPERIMENTAL_TIME_TO_FIRST_BYTE: "Server response (TTFB)",
};

export default function PerformancePanel({
  siteId,
  initial,
  apiBase,
  siteUrl,
}: {
  siteId: string;
  initial: PerfRow | null;
  apiBase: string;
  siteUrl: string;
}) {
  const [data, setData] = useState<PerfRow | null>(initial);
  const [strategy, setStrategy] = useState<"mobile" | "desktop">("mobile");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(next: "mobile" | "desktop") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/sites/${siteId}/performance?strategy=${next}`, {
        method: "POST",
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d?.error ?? "PageSpeed run failed");
      setData(d.latest);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PageSpeed run failed");
    } finally {
      setBusy(false);
    }
  }

  async function loadStrategy(next: "mobile" | "desktop") {
    setStrategy(next);
    setError(null);
    const res = await fetch(`${apiBase}/sites/${siteId}/performance?strategy=${next}`);
    const d = await res.json();
    setData(res.ok ? d.latest : null);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="tablist" aria-label="Device">
          {(["mobile", "desktop"] as const).map((s) => (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={strategy === s}
              onClick={() => loadStrategy(s)}
              className={`rounded-md border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] transition-colors ${
                strategy === s ? "border-signal text-signal" : "border-hairline text-muted hover:text-ink"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => run(strategy)}
          disabled={busy}
          className="rounded-md bg-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel disabled:opacity-60"
        >
          {busy ? "Testing… (~20s)" : data ? "Re-test" : "Run test"}
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-md border border-warn/50 bg-warn/5 px-4 py-3 font-mono text-xs text-ink">
          <span className="mr-3 uppercase tracking-[0.2em] text-warn">PageSpeed</span>
          {error}
        </div>
      )}

      {!data && !busy && !error && (
        <div className="mt-6 rounded-lg border border-dashed border-hairline px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            No test yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Run a PageSpeed test to see how fast {siteUrl} loads and what&apos;s slowing it down.
          </p>
        </div>
      )}

      {data && (
        <>
          <section className="mt-6 rounded-lg border border-hairline bg-card px-5 py-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-center gap-8">
              <Ring label="Performance" value={data.performance} />
              <Ring label="Accessibility" value={data.accessibility} />
              <Ring label="Best practices" value={data.best_practices} />
              <Ring label="SEO" value={data.seo} />
            </div>
            <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
              Lighthouse · {strategy} · {new Date(data.created_at).toLocaleString("en-GB")}
            </p>
          </section>

          {data.field && Object.keys(data.field).length > 0 && (
            <section className="mt-6">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
                Real-user experience (last 28 days)
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {Object.entries(data.field).map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-hairline bg-card px-4 py-3 shadow-sm">
                    <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
                      {CWV_LABEL[k] ?? k}
                    </p>
                    <p
                      className="mt-1 font-mono text-sm font-semibold"
                      style={{
                        color:
                          v.category === "FAST"
                            ? "rgb(var(--c-good))"
                            : v.category === "AVERAGE"
                              ? "rgb(var(--c-warn))"
                              : "rgb(var(--c-bad))",
                      }}
                    >
                      {v.category.toLowerCase()}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.opportunities && data.opportunities.length > 0 && (
            <section className="mt-8">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
                What&apos;s slowing it down
              </h2>
              <ul className="mt-3 space-y-2">
                {data.opportunities.map((o) => (
                  <li
                    key={o.id}
                    className="flex items-start justify-between gap-4 rounded-lg border border-hairline bg-card px-4 py-3 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-ink">{o.title}</p>
                      {o.description && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted">{o.description}</p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-xs text-warn">
                      ~{(o.savingsMs / 1000).toFixed(1)}s
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
