"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  fmtCtr,
  fmtInt,
  fmtPos,
  formatCountDelta,
  formatPositionDelta,
  type Delta,
} from "@/lib/format";
import type { ArticleDraft } from "@/lib/store";

interface GscTotals {
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

interface GscData {
  connected: boolean;
  configured: boolean;
  siteUrl?: string;
  sites?: string[];
  window?: { startDate: string; endDate: string };
  totals?: GscTotals;
  prevTotals?: GscTotals;
  trend?: { date: string; clicks: number }[];
  topQueries?: {
    query: string;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  }[];
}

const GSC_ERROR_COPY: Record<string, string> = {
  no_code: "Google didn't return an authorisation code — try connecting again.",
  no_refresh_token:
    "Google didn't issue a refresh token. Remove the app's access at myaccount.google.com/permissions, then connect again.",
  exchange_failed: "Exchanging the Google code failed — check the client ID/secret and try again.",
  access_denied: "You declined the Google consent screen.",
};

function DeltaTag({ delta }: { delta: Delta | null }) {
  if (!delta) return null;
  return (
    <span className={`font-mono text-[11px] ${delta.good ? "text-good" : "text-bad"}`}>
      {delta.arrow} {delta.label}
    </span>
  );
}

function MetricCard({
  label,
  value,
  delta,
}: {
  label: string;
  value: string;
  delta: Delta | null;
}) {
  return (
    <div className="rounded-lg border border-hairline bg-white px-5 py-4 shadow-sm">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">{label}</p>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="font-mono text-2xl font-semibold tracking-tight text-ink">{value}</span>
        <DeltaTag delta={delta} />
      </div>
    </div>
  );
}

function TrendChart({ trend }: { trend: { date: string; clicks: number }[] }) {
  if (trend.length < 2) {
    return <p className="font-mono text-xs text-muted">Not enough data for a trend yet.</p>;
  }
  const W = 560;
  const H = 120;
  const PAD = 4;
  const max = Math.max(...trend.map((t) => t.clicks), 1);
  const pts = trend.map((t, i) => {
    const x = PAD + (i / (trend.length - 1)) * (W - PAD * 2);
    const y = H - PAD - (t.clicks / max) * (H - PAD * 2);
    return { x, y };
  });
  const line = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${PAD},${H - PAD} ${line} ${W - PAD},${H - PAD}`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Clicks per day over the last ${trend.length} days`}
      >
        <polygon points={area} fill="rgba(10,166,184,0.08)" />
        <polyline
          points={line}
          fill="none"
          stroke="#0AA6B8"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-muted">
        <span>{trend[0].date}</span>
        <span>{trend[trend.length - 1].date}</span>
      </div>
    </div>
  );
}

function SectionHeading({ index, title }: { index: string; title: string }) {
  return (
    <h2 className="flex items-baseline gap-3">
      <span className="font-mono text-[11px] tracking-[0.25em] text-signal">{index}</span>
      <span className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">{title}</span>
    </h2>
  );
}

function SearchDashboard() {
  const gscError = useSearchParams().get("gsc_error");

  const [data, setData] = useState<GscData | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<ArticleDraft[]>([]);
  const [keyword, setKeyword] = useState("");
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [openDraft, setOpenDraft] = useState<string | null>(null);

  const load = useCallback(async (site?: string) => {
    setDataError(null);
    try {
      const [gscRes, artRes] = await Promise.all([
        fetch(`/api/gsc/data${site ? `?site=${encodeURIComponent(site)}` : ""}`),
        fetch("/api/articles"),
      ]);
      const gsc = await gscRes.json();
      if (!gscRes.ok) throw new Error(gsc?.error ?? "Search Console query failed");
      setData(gsc);
      const art = await artRes.json();
      if (artRes.ok) setDrafts(art.drafts ?? []);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to load data");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!keyword.trim() || generating) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch("/api/articles/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keyword: keyword.trim() }),
      });
      const draft = await res.json();
      if (!res.ok) throw new Error(draft?.error ?? "Generation failed");
      setDrafts((d) => [draft, ...d]);
      setKeyword("");
      setOpenDraft(draft.id);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  const connected = data?.connected ?? false;
  const totals = data?.totals;
  const prev = data?.prevTotals;
  const hasRows = (totals?.impressions ?? 0) > 0 || (totals?.clicks ?? 0) > 0;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-8 flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Webly / Sentinel
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
            Search performance
          </h1>
          {data?.siteUrl &&
            ((data.sites?.length ?? 0) > 1 ? (
              <select
                value={data.siteUrl}
                onChange={(e) => load(e.target.value)}
                aria-label="Property"
                className="mt-2 rounded-md border border-ink/15 bg-white px-2 py-1.5 font-mono text-xs text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                {data.sites!.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            ) : (
              <p className="mt-2 font-mono text-xs text-muted">{data.siteUrl}</p>
            ))}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span
            className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.15em] ${
              connected ? "border-good/40 text-good" : "border-muted/40 text-muted"
            }`}
          >
            Search Console · {connected ? "connected" : "not connected"}
          </span>
          <nav className="flex gap-4">
            <Link
              href="/"
              className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-ink"
            >
              Teardown
            </Link>
            <Link
              href="/dashboard"
              className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-ink"
            >
              Reports
            </Link>
          </nav>
        </div>
      </header>

      {(gscError || dataError) && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-warn/50 bg-warn/5 px-4 py-3 font-mono text-xs text-ink"
        >
          <span className="mr-3 uppercase tracking-[0.2em] text-warn">
            {gscError ? "Connect failed" : "Error"}
          </span>
          {gscError ? (GSC_ERROR_COPY[gscError] ?? gscError) : dataError}
        </div>
      )}

      {/* ── Disconnected / unconfigured state ─────────────────────────── */}
      {data && !connected && (
        <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            {data.configured ? "Search Console not connected" : "Search Console not configured"}
          </p>
          {data.configured ? (
            <>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                Connect the Google account that owns the verified property to pull real search
                data.
              </p>
              <a
                href="/api/gsc/auth"
                className="mt-6 inline-block rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel"
              >
                Connect Search Console
              </a>
            </>
          ) : (
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Add <span className="font-mono">GOOGLE_CLIENT_ID</span>,{" "}
              <span className="font-mono">GOOGLE_CLIENT_SECRET</span> and{" "}
              <span className="font-mono">GSC_SITE_URL</span> to{" "}
              <span className="font-mono">.env.local</span> (see TONIGHT_LOCAL §A), then reload.
            </p>
          )}
        </div>
      )}

      {/* ── Connected: metrics ────────────────────────────────────────── */}
      {connected && totals && (
        <>
          {!hasRows ? (
            <div className="rounded-lg border border-dashed border-ink/15 px-6 py-12 text-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
                Connected — no data yet
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                New or recently verified properties can take a few days to show data. Also check
                that <span className="font-mono">GSC_SITE_URL</span> exactly matches the verified
                property format.
              </p>
            </div>
          ) : (
            <>
              <section>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
                </div>
                <p className="mt-2 font-mono text-[10px] text-muted">
                  last 28 days · ends {data?.window?.endDate} (Search Console lags ~3 days)
                </p>
              </section>

              <section className="mt-10">
                <SectionHeading index="01" title="Clicks trend" />
                <div className="mt-4 rounded-lg border border-hairline bg-white p-5 shadow-sm">
                  <TrendChart trend={data?.trend ?? []} />
                </div>
              </section>

              <section className="mt-10">
                <SectionHeading index="02" title="Top queries" />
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
                      {(data?.topQueries ?? []).map((q) => (
                        <tr key={q.query}>
                          <td className="px-4 py-2.5 font-mono text-xs text-ink">{q.query}</td>
                          <td className="px-4 py-2.5 font-mono text-xs">{fmtInt(q.clicks)}</td>
                          <td className="px-4 py-2.5 font-mono text-xs">
                            {fmtInt(q.impressions)}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-xs">{fmtCtr(q.ctr)}</td>
                          <td className="px-4 py-2.5 font-mono text-xs">{fmtPos(q.position)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}

      {/* ── Articles ──────────────────────────────────────────────────── */}
      <section className="mt-10">
        <SectionHeading index="03" title="Article drafts" />
        <form onSubmit={handleGenerate} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="target keyword, e.g. small business seo checklist"
            className="w-full rounded-md border border-ink/15 bg-white px-4 py-3 font-mono text-sm text-ink placeholder:text-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          />
          <button
            type="submit"
            disabled={generating}
            className="shrink-0 rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-60"
          >
            {generating ? "Writing…" : "Generate article"}
          </button>
        </form>
        {generating && (
          <p className="mt-2 animate-pulse font-mono text-xs text-muted" role="status">
            ▸ drafting — can take up to 2 minutes…
          </p>
        )}
        {genError && (
          <p role="alert" className="mt-2 font-mono text-xs text-warn">
            {genError}
          </p>
        )}

        <ul className="mt-5 space-y-3">
          {drafts.map((d) => (
            <li key={d.id} className="rounded-lg border border-hairline bg-white shadow-sm">
              <button
                type="button"
                onClick={() => setOpenDraft(openDraft === d.id ? null : d.id)}
                className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left"
              >
                <div>
                  <p className="font-display text-base font-medium leading-snug">{d.title}</p>
                  <p className="mt-1 font-mono text-xs text-muted">→ {d.keyword}</p>
                </div>
                <span className="shrink-0 rounded-sm border border-signal/40 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] text-signal">
                  Draft
                </span>
              </button>
              {openDraft === d.id && (
                <div className="border-t border-hairline px-5 py-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                    Meta description
                  </p>
                  <p className="mt-1 text-sm text-ink/80">{d.metaDescription}</p>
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
        <p className="mt-4 font-mono text-[10px] uppercase leading-relaxed tracking-[0.15em] text-muted">
          Drafts are local only — publishing is the gated write path, not tonight.
        </p>
      </section>
    </main>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchDashboard />
    </Suspense>
  );
}
