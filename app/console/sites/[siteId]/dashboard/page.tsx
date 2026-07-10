import Link from "next/link";
import { notFound } from "next/navigation";
import { fmtInt, formatRankPage } from "@/lib/format";
import { getMockSite } from "@/lib/mock-console";

// Simplified dashboard (§7): plain-English outcomes, never Google's vocabulary.
// CTR is deliberately hidden in this view; the pro toggle (Phase 3) reveals raw GSC.

function TrendNote({ pct }: { pct: number }) {
  if (pct === 0) return <span className="text-muted">flat this month</span>;
  const up = pct > 0;
  return (
    <span className={up ? "text-good" : "text-bad"}>
      {up ? "up" : "down"} {Math.abs(pct)}% this month
    </span>
  );
}

export default function SiteDashboard({ params }: { params: { siteId: string } }) {
  const site = getMockSite(params.siteId);
  if (!site) notFound();

  const rank = formatRankPage(site.position, site.prevPosition);
  const maxVisits = Math.max(...site.topQueries.map((q) => q.visits), 1);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        {/* Lead with a sentence, not a number */}
        <h1 className="mt-2 max-w-xl font-display text-2xl font-semibold leading-snug tracking-tight sm:text-3xl">
          {site.leadSentence}
        </h1>
      </header>

      {/* ── The three plain-English readouts ─────────────────────────── */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-hairline bg-white px-5 py-4 shadow-sm">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            Seen in Google
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink">
            {fmtInt(site.seen)}
          </p>
          <p className="mt-1 text-xs">
            <TrendNote pct={site.seenDeltaPct} />
          </p>
        </div>
        <div className="rounded-lg border border-hairline bg-white px-5 py-4 shadow-sm">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            Visited your site
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-ink">
            {fmtInt(site.visited)}
          </p>
          <p className="mt-1 text-xs">
            <TrendNote pct={site.visitedDeltaPct} />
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

      {/* ── What people search to find you ───────────────────────────── */}
      <section className="mt-10">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          What people search to find you
        </h2>
        <div className="mt-4 rounded-lg border border-hairline bg-white px-5 py-4 shadow-sm">
          <ul className="space-y-3">
            {site.topQueries.map((q) => (
              <li key={q.query}>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0 truncate font-mono text-xs text-ink">{q.query}</span>
                  <span className="shrink-0 font-mono text-xs text-muted">
                    {q.visits} {q.visits === 1 ? "visit" : "visits"}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-paper">
                  <div
                    className="h-1.5 rounded-full bg-signal"
                    style={{ width: `${Math.max((q.visits / maxVisits) * 100, 2)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Insight nudge → Approvals ────────────────────────────────── */}
      <section className="mt-10">
        <Link
          href={`/console/sites/${site.id}/approvals`}
          className="flex items-center justify-between gap-4 rounded-lg border border-signal/30 bg-signal/5 px-5 py-4 transition-colors hover:border-signal/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
        >
          <p className="text-sm text-ink">{site.nudge}</p>
          <span aria-hidden className="shrink-0 font-mono text-xs text-signal">
            →
          </span>
        </Link>
      </section>
    </main>
  );
}
