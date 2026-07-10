import type { Difficulty, Teardown, Threat } from "@/lib/types";
import ScoreGauge from "./ScoreGauge";

interface ReportViewProps {
  teardown: Teardown;
  generatedAt?: string;
}

const fmt = (n: number) => n.toLocaleString("en-US");

/** Small mono tag marking every number as an estimate — keeps the report honest. */
function EstTag() {
  return (
    <span className="rounded-sm border border-muted/40 px-1 py-px font-mono text-[9px] uppercase tracking-[0.15em] text-muted">
      est.
    </span>
  );
}

function levelClasses(level: Threat | Difficulty) {
  // warn amber is reserved for high threat / high difficulty only
  if (level === "high") return "border-warn/60 text-warn";
  if (level === "medium") return "border-ink/25 text-ink/70";
  return "border-muted/30 text-muted";
}

function LevelTag({ level }: { level: Threat | Difficulty }) {
  return (
    <span
      className={`rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] ${levelClasses(level)}`}
    >
      {level}
    </span>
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

export default function ReportView({ teardown, generatedAt }: ReportViewProps) {
  return (
    <article className="overflow-hidden rounded-lg border border-ink/10 bg-white shadow-sm print:rounded-none print:border-0 print:shadow-none">
      {/* ── Dark header band: identity + the gauge ─────────────────────── */}
      <header className="print-avoid-break bg-panel px-6 py-8 text-paper sm:px-10 sm:py-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-signal">
              Sentinal teardown
            </p>
            <h1 className="mt-3 break-all font-mono text-2xl font-medium tracking-tight sm:text-3xl">
              {teardown.domain}
            </h1>
            {teardown.fetchFailed && (
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/40">
                live fetch failed — inferred from domain only
              </p>
            )}
            <p className="mt-5 text-sm leading-relaxed text-paper/80">{teardown.brandSummary}</p>

            <dl className="mt-6 space-y-3 border-t border-paper/10 pt-5">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.25em] text-paper/50">
                  Positioning
                </dt>
                <dd className="mt-1 font-display text-base">{teardown.positioning}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-[0.25em] text-paper/50">
                  Audience
                </dt>
                <dd className="mt-1 text-sm text-paper/80">{teardown.audience}</dd>
              </div>
            </dl>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-6">
            <ScoreGauge score={teardown.opportunityScore} />
            <div className="text-center">
              <p className="font-mono text-2xl font-semibold text-paper">
                +{fmt(teardown.estMonthlyTrafficUplift)}
              </p>
              <p className="mt-1 flex items-center justify-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-paper/50">
                monthly visits ceiling <EstTag />
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="px-6 py-8 sm:px-10 sm:py-10">
        {/* ── 01 Competitor map ──────────────────────────────────────────── */}
        <section>
          <SectionHeading index="01" title="Competitor map" />
          <ul className="mt-5 divide-y divide-ink/10">
            {teardown.competitors.map((c) => (
              <li key={c.domain} className="flex items-start justify-between gap-4 py-4">
                <div>
                  <p className="font-display text-base font-medium">
                    {c.name}{" "}
                    <span className="ml-2 font-mono text-xs font-normal text-muted">{c.domain}</span>
                  </p>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink/70">{c.reason}</p>
                </div>
                <LevelTag level={c.threat} />
              </li>
            ))}
          </ul>
        </section>

        {/* ── 02 Keyword gaps ────────────────────────────────────────────── */}
        <section className="mt-10 border-t border-ink/10 pt-8">
          <SectionHeading index="02" title="Keyword gaps" />
          <ul className="mt-5 divide-y divide-ink/10">
            {teardown.keywordGaps.map((k) => (
              <li
                key={k.keyword}
                className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <div className="min-w-0">
                  <p className="font-mono text-sm text-ink">{k.keyword}</p>
                  <p className="mt-0.5 text-sm text-ink/60">{k.whyItMatters}</p>
                </div>
                <p className="flex shrink-0 items-center gap-1.5 font-mono text-sm text-ink">
                  {fmt(k.estMonthlyVolume)}
                  <span className="text-muted">/mo</span> <EstTag />
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* ── 03 Content opportunities ───────────────────────────────────── */}
        <section className="mt-10 border-t border-ink/10 pt-8">
          <SectionHeading index="03" title="Content opportunities" />
          <ul className="mt-5 divide-y divide-ink/10">
            {teardown.contentIdeas.map((idea) => (
              <li key={idea.title} className="py-4">
                <div className="flex items-start justify-between gap-4">
                  <p className="font-display text-base font-medium leading-snug">{idea.title}</p>
                  <LevelTag level={idea.difficulty} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
                  <span className="font-mono text-xs text-muted">→ {idea.targetKeyword}</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
                    {idea.intent}
                  </span>
                  <span className="flex items-center gap-1.5 font-mono text-xs text-ink">
                    {fmt(idea.estMonthlyTraffic)}
                    <span className="text-muted">/mo</span> <EstTag />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* ── 04 Quick wins ──────────────────────────────────────────────── */}
        <section className="mt-10 border-t border-ink/10 pt-8">
          <SectionHeading index="04" title="Quick wins" />
          <ol className="mt-5 space-y-3">
            {teardown.quickWins.map((win, i) => (
              <li key={win} className="flex gap-4">
                <span className="shrink-0 font-mono text-xs text-signal">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-sm leading-relaxed text-ink/80">{win}</p>
              </li>
            ))}
          </ol>
        </section>

        <footer className="mt-10 flex flex-col gap-2 border-t border-ink/10 pt-6 sm:flex-row sm:items-baseline sm:justify-between">
          <p className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.15em] text-muted">
            All volume and traffic figures are directional estimates for prioritisation — verify
            against live keyword data before reporting.
          </p>
          <p className="shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
            <span className="text-signal">Sentinal</span> / Webly
            {generatedAt ? ` — ${generatedAt}` : ""}
          </p>
        </footer>
      </div>
    </article>
  );
}
