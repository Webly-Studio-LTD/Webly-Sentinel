"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { fmtCtr, fmtInt, fmtPos, formatCountDelta, formatPositionDelta, type Delta } from "@/lib/format";
import type { RangeSummary } from "@/lib/gsc-summary";

const RANGES = [
  { key: "28d", label: "Month" },
  { key: "90d", label: "3 months" },
  { key: "12m", label: "Year" },
  { key: "16m", label: "Lifetime" },
] as const;

type RangeKey = (typeof RANGES)[number]["key"];

// ── Chart ────────────────────────────────────────────────────────────────

function LineChart({
  points,
  metric,
  color,
  bucket,
}: {
  points: { label: string; v: number }[];
  metric: string;
  color: string; // css color
  bucket: "day" | "week";
}) {
  if (points.length < 2) {
    return <p className="font-mono text-xs text-muted">Not enough data yet.</p>;
  }
  const W = 560;
  const H = 130;
  const PAD = 4;
  const max = Math.max(...points.map((p) => p.v), 1);
  const pts = points.map((p, i) => ({
    x: PAD + (i / (points.length - 1)) * (W - PAD * 2),
    y: H - PAD - (p.v / max) * (H - PAD * 2),
  }));
  const line = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
          {metric} <span className="normal-case">· per {bucket}</span>
        </p>
        <p className="font-mono text-[10px] text-muted">peak {fmtInt(max)}</p>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 w-full"
        role="img"
        aria-label={`${metric} per ${bucket}`}
      >
        <polygon
          points={`${PAD},${H - PAD} ${line} ${W - PAD},${H - PAD}`}
          fill={color}
          opacity="0.09"
        />
        <polyline
          points={line}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-muted">
        <span>{points[0].label}</span>
        <span>{points[points.length - 1].label}</span>
      </div>
    </div>
  );
}

// ── Metric card ──────────────────────────────────────────────────────────

function MetricCard({ label, value, delta }: { label: string; value: string; delta: Delta | null }) {
  return (
    <div className="rounded-lg border border-hairline bg-card px-5 py-4 shadow-sm">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">{label}</p>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="font-mono text-2xl font-semibold tracking-tight text-ink">{value}</span>
        {delta && (
          <span className={`font-mono text-[11px] ${delta.good ? "text-good" : "text-bad"}`}>
            {delta.arrow} {delta.label}
          </span>
        )}
      </div>
    </div>
  );
}

// ── Panel ────────────────────────────────────────────────────────────────

export default function DashboardPanel({
  siteId,
  siteUrl,
  proView,
  openIssues,
  apiBase = "/api/console",
  approvalsHref,
}: {
  siteId: string;
  siteUrl: string;
  proView: boolean;
  openIssues: number;
  apiBase?: string;
  approvalsHref?: string;
}) {
  const [range, setRange] = useState<RangeKey>("28d");
  const [data, setData] = useState<RangeSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (r: RangeKey) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${apiBase}/sites/${siteId}/gsc?range=${r}`);
        const d = await res.json();
        if (!res.ok) throw new Error(d?.error ?? "Search Console query failed");
        setData(d);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Search Console query failed");
      } finally {
        setLoading(false);
      }
    },
    [siteId, apiBase],
  );

  useEffect(() => {
    load(range);
  }, [load, range]);

  const totals = data?.totals;
  const prev = data?.prevTotals ?? null;

  return (
    <div>
      {/* Range switcher */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Date range">
        {RANGES.map((r) => (
          <button
            key={r.key}
            type="button"
            role="tab"
            aria-selected={range === r.key}
            onClick={() => setRange(r.key)}
            className={`rounded-md border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
              range === r.key
                ? "border-signal text-signal"
                : "border-hairline text-muted hover:text-ink"
            }`}
          >
            {r.label}
          </button>
        ))}
        {range === "16m" && (
          <span className="self-center font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
            Google keeps ~16 months — this is the full history
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-md border border-warn/50 bg-warn/5 px-4 py-3 font-mono text-xs text-ink"
        >
          <span className="mr-3 uppercase tracking-[0.2em] text-warn">Search data error</span>
          {error}
        </div>
      )}

      {loading && !data && (
        <p className="mt-6 animate-pulse font-mono text-xs text-muted" role="status">
          ▸ pulling Search Console data…
        </p>
      )}

      {totals && (
        <div className={loading ? "opacity-50 transition-opacity" : "transition-opacity"}>
          {/* Metric cards — always visible, real labels */}
          <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MetricCard
              label="Clicks"
              value={fmtInt(totals.clicks)}
              delta={prev ? formatCountDelta(totals.clicks, prev.clicks) : null}
            />
            <MetricCard
              label="Impressions"
              value={fmtInt(totals.impressions)}
              delta={prev ? formatCountDelta(totals.impressions, prev.impressions) : null}
            />
            <MetricCard
              label="Avg CTR"
              value={fmtCtr(totals.ctr)}
              delta={prev ? formatCountDelta(totals.ctr, prev.ctr) : null}
            />
            <MetricCard
              label="Avg position"
              value={fmtPos(totals.position)}
              delta={prev ? formatPositionDelta(totals.position, prev.position) : null}
            />
          </section>
          <p className="mt-2 font-mono text-[10px] text-muted">
            {data?.window.startDate} → {data?.window.endDate}
            {prev ? " · deltas vs the previous period" : " · full history (no prior period to compare)"}
          </p>

          {/* Graphs — one axis each, never dual */}
          <section className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-hairline bg-card p-5 shadow-sm">
              <LineChart
                points={(data?.trend ?? []).map((t) => ({ label: t.label, v: t.clicks }))}
                metric="Clicks"
                color="rgb(var(--c-signal))"
                bucket={data?.bucket ?? "day"}
              />
            </div>
            <div className="rounded-lg border border-hairline bg-card p-5 shadow-sm">
              <LineChart
                points={(data?.trend ?? []).map((t) => ({ label: t.label, v: t.impressions }))}
                metric="Impressions"
                color="rgb(244 114 182)"
                bucket={data?.bucket ?? "day"}
              />
            </div>
          </section>

          {/* Pro view: the query/page detail lives here, not in the default view */}
          {proView && (
            <section className="mt-10">
              <h2 className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-signal">
                  Pro view
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  queries &amp; pages · this range
                </span>
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
                {(
                  [
                    ["Top queries", "Query", data?.topQueries ?? [], (r: { query: string }) => r.query],
                    ["Top pages", "Page", data?.topPages ?? [], (r: { page: string }) => r.page],
                  ] as const
                ).map(([title, firstCol, rows, keyOf]) => (
                  <div
                    key={title}
                    className="overflow-x-auto rounded-lg border border-hairline bg-card shadow-sm"
                  >
                    <p className="border-b border-hairline px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                      {title}
                    </p>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-hairline">
                          {[firstCol, "Clicks", "Impr.", "CTR", "Pos."].map((h) => (
                            <th
                              key={h}
                              className="px-4 py-2 text-left font-mono text-[10px] font-normal uppercase tracking-[0.15em] text-muted first:w-1/2"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {(rows as Array<Record<string, number | string>>).slice(0, 12).map((r) => (
                          <tr key={keyOf(r as never)}>
                            <td className="max-w-[220px] truncate px-4 py-2 font-mono text-xs text-ink">
                              {keyOf(r as never)}
                            </td>
                            <td className="px-4 py-2 font-mono text-xs">{fmtInt(r.clicks as number)}</td>
                            <td className="px-4 py-2 font-mono text-xs">
                              {fmtInt(r.impressions as number)}
                            </td>
                            <td className="px-4 py-2 font-mono text-xs">{fmtCtr(r.ctr as number)}</td>
                            <td className="px-4 py-2 font-mono text-xs">{fmtPos(r.position as number)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Insight nudge → Approvals */}
          {openIssues > 0 && (
            <section className="mt-10">
              <Link
                href={approvalsHref ?? `/console/sites/${siteId}/approvals`}
                className="flex items-center justify-between gap-4 rounded-lg border border-signal/30 bg-signal/5 px-5 py-4 transition-colors hover:border-signal/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                <p className="text-sm text-ink">
                  {openIssues} on-page {openIssues === 1 ? "fix" : "fixes"} spotted for {siteUrl} —
                  Review
                </p>
                <span aria-hidden className="shrink-0 font-mono text-xs text-signal">
                  →
                </span>
              </Link>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
