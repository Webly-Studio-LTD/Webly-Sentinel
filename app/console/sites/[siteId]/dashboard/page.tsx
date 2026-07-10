import Link from "next/link";
import { listIssues, upsertSnapshot } from "@/lib/console-db";
import { requireSite } from "@/lib/console-helpers";
import { getSettings } from "@/lib/console-db";
import { fetchSearchSummary, leadSentence, type SearchSummary } from "@/lib/gsc-summary";
import { fmtCtr, fmtInt, fmtPos, formatCountDelta, formatPositionDelta, formatRankPage } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function TrendNote({ current, previous }: { current: number; previous: number }) {
  const delta = formatCountDelta(current, previous);
  if (!delta) return <span className="text-muted">flat this month</span>;
  return (
    <span className={delta.good ? "text-good" : "text-bad"}>
      {delta.good ? "up" : "down"} {delta.label.replace(/[+−]/, "")} this month
    </span>
  );
}

function ProTrendChart({ trend }: { trend: { date: string; clicks: number }[] }) {
  if (trend.length < 2) return null;
  const W = 560;
  const H = 100;
  const PAD = 4;
  const max = Math.max(...trend.map((t) => t.clicks), 1);
  const pts = trend.map((t, i) => ({
    x: PAD + (i / (trend.length - 1)) * (W - PAD * 2),
    y: H - PAD - (t.clicks / max) * (H - PAD * 2),
  }));
  const line = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Clicks per day">
      <polygon points={`${PAD},${H - PAD} ${line} ${W - PAD},${H - PAD}`} fill="rgba(10,166,184,0.08)" />
      <polyline points={line} fill="none" stroke="#0AA6B8" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export default async function SiteDashboard({ params }: { params: { siteId: string } }) {
  const { site } = await requireSite(params.siteId);
  const settings = await getSettings(site.id);

  // ── Not connected yet ────────────────────────────────────────────────
  if (!site.property_string) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
        <header className="mb-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Dashboard</h1>
        </header>
        <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Search data not connected
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Connect this site&apos;s Search Console property in Settings and the dashboard fills
            with real data.
          </p>
          <Link
            href={`/console/sites/${site.id}/settings`}
            className="mt-6 inline-block rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel"
          >
            Open Settings
          </Link>
        </div>
      </main>
    );
  }

  // ── Connected: pull live data ────────────────────────────────────────
  let summary: SearchSummary | null = null;
  let gscError: string | null = null;
  try {
    summary = await fetchSearchSummary(site.property_string);
    // persist today's snapshot (idempotent per day)
    await upsertSnapshot(site.id, {
      date: summary.window.endDate,
      clicks: summary.totals.clicks,
      impressions: summary.totals.impressions,
      ctr: summary.totals.ctr,
      position: summary.totals.position,
      top_queries: summary.topQueries,
    }).catch(() => {});
  } catch (err) {
    gscError = err instanceof Error ? err.message : "Search Console query failed";
  }

  const openIssues = ((await listIssues(site.id)) as { status: string }[]).filter(
    (i) => i.status !== "resolved",
  ).length;

  if (gscError || !summary) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
        <header className="mb-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Dashboard</h1>
        </header>
        <div role="alert" className="rounded-md border border-warn/50 bg-warn/5 px-4 py-3 font-mono text-xs text-ink">
          <span className="mr-3 uppercase tracking-[0.2em] text-warn">Search data error</span>
          {gscError}
        </div>
      </main>
    );
  }

  const { totals, prevTotals, topQueries } = summary;
  const hasRows = totals.impressions > 0 || totals.clicks > 0;
  const rank = formatRankPage(totals.position, prevTotals.position);
  const maxVisits = Math.max(...topQueries.map((q) => q.clicks), 1);
  const posDelta = formatPositionDelta(totals.position, prevTotals.position);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 max-w-xl font-display text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">
          {hasRows ? leadSentence(totals, prevTotals) : "Waiting for Google to report data."}
        </h1>
      </header>

      {!hasRows ? (
        <div className="rounded-lg border border-dashed border-ink/15 px-6 py-12 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Connected — no data yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            New or recently verified properties can take a few days to show anything.
          </p>
        </div>
      ) : (
        <>
          {/* ── Simple, plain-English readouts (CTR deliberately hidden) ── */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-hairline bg-white px-5 py-4 shadow-sm">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                Seen in Google
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink">
                {fmtInt(totals.impressions)}
              </p>
              <p className="mt-1 text-xs">
                <TrendNote current={totals.impressions} previous={prevTotals.impressions} />
              </p>
            </div>
            <div className="rounded-lg border border-hairline bg-white px-5 py-4 shadow-sm">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                Visited your site
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink">
                {fmtInt(totals.clicks)}
              </p>
              <p className="mt-1 text-xs">
                <TrendNote current={totals.clicks} previous={prevTotals.clicks} />
              </p>
            </div>
            <div className="rounded-lg border border-hairline bg-white px-5 py-4 shadow-sm">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                Where you rank
              </p>
              <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink">
                {rank.page}
              </p>
              <p className="mt-1 text-xs">
                {rank.climbing ? (
                  <span className="text-good">climbing</span>
                ) : (
                  <span className="text-muted">holding</span>
                )}
              </p>
            </div>
          </section>

          {/* ── What people search to find you ─────────────────────────── */}
          <section className="mt-10">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
              What people search to find you
            </h2>
            <div className="mt-4 rounded-lg border border-hairline bg-white px-5 py-4 shadow-sm">
              <ul className="space-y-3">
                {topQueries.slice(0, 8).map((q) => (
                  <li key={q.query}>
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="min-w-0 truncate font-mono text-xs text-ink">{q.query}</span>
                      <span className="shrink-0 font-mono text-xs text-muted">
                        {q.clicks} {q.clicks === 1 ? "visit" : "visits"}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-paper">
                      <div
                        className="h-1.5 rounded-full bg-signal"
                        style={{ width: `${Math.max((q.clicks / maxVisits) * 100, 2)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* ── Insight nudge → Approvals ──────────────────────────────── */}
          {openIssues > 0 && (
            <section className="mt-10">
              <Link
                href={`/console/sites/${site.id}/approvals`}
                className="flex items-center justify-between gap-4 rounded-lg border border-signal/30 bg-signal/5 px-5 py-4 transition-colors hover:border-signal/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                <p className="text-sm text-ink">
                  {openIssues} on-page {openIssues === 1 ? "fix" : "fixes"} spotted that could
                  improve how Google reads this site — Review
                </p>
                <span aria-hidden className="shrink-0 font-mono text-xs text-signal">
                  →
                </span>
              </Link>
            </section>
          )}

          {/* ── Pro view (operator only) ───────────────────────────────── */}
          {settings.pro_view && (
            <section className="mt-12 border-t border-hairline pt-8">
              <h2 className="flex items-baseline gap-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-signal">
                  Pro view
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  raw Search Console · last 28 days · ends {summary.window.endDate}
                </span>
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  [
                    ["Clicks", fmtInt(totals.clicks), formatCountDelta(totals.clicks, prevTotals.clicks)],
                    ["Impressions", fmtInt(totals.impressions), formatCountDelta(totals.impressions, prevTotals.impressions)],
                    ["Avg CTR", fmtCtr(totals.ctr), formatCountDelta(totals.ctr, prevTotals.ctr)],
                    ["Avg position", fmtPos(totals.position), posDelta],
                  ] as const
                ).map(([label, value, delta]) => (
                  <div key={label} className="rounded-lg border border-hairline bg-white px-4 py-3 shadow-sm">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">{label}</p>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="font-mono text-lg font-semibold text-ink">{value}</span>
                      {delta && (
                        <span className={`font-mono text-[10px] ${delta.good ? "text-good" : "text-bad"}`}>
                          {delta.arrow} {delta.label}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-lg border border-hairline bg-white p-5 shadow-sm">
                <ProTrendChart trend={summary.trend} />
              </div>
              <div className="mt-4 overflow-x-auto rounded-lg border border-hairline bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-hairline">
                      {["Query", "Clicks", "Impr.", "CTR", "Pos."].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-2.5 text-left font-mono text-[10px] font-normal uppercase tracking-[0.2em] text-muted first:w-1/2"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {topQueries.map((q) => (
                      <tr key={q.query}>
                        <td className="px-4 py-2.5 font-mono text-xs text-ink">{q.query}</td>
                        <td className="px-4 py-2.5 font-mono text-xs">{fmtInt(q.clicks)}</td>
                        <td className="px-4 py-2.5 font-mono text-xs">{fmtInt(q.impressions)}</td>
                        <td className="px-4 py-2.5 font-mono text-xs">{fmtCtr(q.ctr)}</td>
                        <td className="px-4 py-2.5 font-mono text-xs">{fmtPos(q.position)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
