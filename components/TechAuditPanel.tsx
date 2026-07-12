"use client";

import { useState } from "react";
import type { TechAuditRow } from "@/lib/console-db";

function scoreColor(v: number | null): string {
  if (v == null) return "var(--c-muted)";
  if (v >= 80) return "rgb(var(--c-good))";
  if (v >= 50) return "rgb(var(--c-warn))";
  return "rgb(var(--c-bad))";
}

function Gauge({ label, value, big = false }: { label: string; value: number | null; big?: boolean }) {
  const r = big ? 40 : 26;
  const c = 2 * Math.PI * r;
  const pct = value == null ? 0 : value / 100;
  const color = scoreColor(value);
  const size = big ? 112 : 64;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90" style={{ width: size, height: size }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--c-hairline))" strokeWidth={big ? 7 : 5} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={big ? 7 : 5}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`font-mono font-semibold ${big ? "text-2xl" : "text-lg"}`} style={{ color }}>
            {value ?? "—"}
          </span>
        </div>
      </div>
      <p className="text-center font-mono text-[9px] uppercase tracking-[0.15em] text-muted">{label}</p>
    </div>
  );
}

function FileCheck({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-hairline bg-card px-3 py-2 shadow-sm">
      <span className="font-mono text-xs text-ink">{label}</span>
      <span
        className="font-mono text-[10px] uppercase tracking-[0.12em]"
        style={{ color: ok ? "rgb(var(--c-good))" : "rgb(var(--c-bad))" }}
      >
        {ok ? "✓ Found" : "Missing"}
      </span>
    </div>
  );
}

const CAT_LABEL: Record<string, string> = { seo: "SEO", llm: "AI", files: "Files" };

export default function TechAuditPanel({
  siteId,
  initial,
  apiBase,
  siteUrl,
}: {
  siteId: string;
  initial: TechAuditRow | null;
  apiBase: string;
  siteUrl: string;
}) {
  const [data, setData] = useState<TechAuditRow | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [llmsBusy, setLlmsBusy] = useState(false);
  const [llmsNote, setLlmsNote] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/sites/${siteId}/tech-audit`, { method: "POST" });
      const d = await res.json();
      if (!res.ok) throw new Error(d?.error ?? "Audit failed");
      setData(d.latest);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audit failed");
    } finally {
      setBusy(false);
    }
  }

  async function publishLlms() {
    setLlmsBusy(true);
    setLlmsNote(null);
    try {
      const res = await fetch(`${apiBase}/sites/${siteId}/propose-llms`, { method: "POST" });
      const d = await res.json();
      if (!res.ok) throw new Error(d?.error ?? "Could not generate llms.txt");
      if (d.created === 0) setLlmsNote(d.note ?? "llms.txt is already up to date.");
      else
        setLlmsNote(
          d.auto
            ? "llms.txt generated and published — it'll be live after the next deploy."
            : "llms.txt generated and queued for approval in Changes.",
        );
    } catch (err) {
      setLlmsNote(err instanceof Error ? err.message : "Could not generate llms.txt");
    } finally {
      setLlmsBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-sm text-muted">
          Issues that can block Google and AI assistants from reading and ranking your site.
        </p>
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="shrink-0 rounded-md bg-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel disabled:opacity-60"
        >
          {busy ? "Auditing…" : data ? "Re-run audit" : "Run audit"}
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-md border border-warn/50 bg-warn/5 px-4 py-3 font-mono text-xs text-ink">
          <span className="mr-3 uppercase tracking-[0.2em] text-warn">Audit</span>
          {error}
        </div>
      )}

      {!data && !busy && !error && (
        <div className="mt-6 rounded-lg border border-dashed border-hairline px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">No audit yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Run an audit to score how well {siteUrl} is set up for Google and AI search.
          </p>
        </div>
      )}

      {data && (
        <>
          <section className="mt-6 rounded-lg border border-hairline bg-card px-5 py-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-center gap-8">
              <Gauge label="Health" value={data.health_score} big />
              <div className="hidden h-16 w-px bg-hairline sm:block" />
              <Gauge label="Page Speed" value={data.pagespeed_score} />
              <Gauge label="SEO" value={data.seo_score} />
              <Gauge label="AI Optimization" value={data.llm_score} />
            </div>
            <p className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
              {new Date(data.created_at).toLocaleString("en-GB")}
              {data.pagespeed_score == null && " · run Performance to include Page Speed"}
            </p>
          </section>

          <section className="mt-6">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">Crawlability files</h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <FileCheck label="sitemap.xml" ok={data.files.sitemap} />
              <FileCheck label="robots.txt" ok={data.files.robots} />
              <FileCheck label="llms.txt" ok={data.files.llms} />
            </div>
            {!data.files.llms && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={publishLlms}
                  disabled={llmsBusy}
                  className="rounded-md border border-signal px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-signal transition-colors hover:bg-signal/10 disabled:opacity-60"
                >
                  {llmsBusy ? "Generating…" : "Generate llms.txt"}
                </button>
                <span className="text-xs text-muted">
                  Auto-writes an AI-crawler file from your pages and publishes it.
                </span>
              </div>
            )}
            {llmsNote && <p className="mt-2 text-xs text-signal">{llmsNote}</p>}
          </section>

          <section className="mt-8">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
              Issues detected{data.issues.length > 0 && ` (${data.issues.length})`}
            </h2>
            {data.issues.length === 0 ? (
              <p className="mt-3 rounded-lg border border-good/40 bg-good/5 px-4 py-3 text-sm text-ink">
                No issues found — this site is well set up for search and AI.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.issues.map((iss) => (
                  <li
                    key={iss.key}
                    className="flex items-start justify-between gap-4 rounded-lg border border-hairline bg-card px-4 py-3 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-ink">{iss.title}</p>
                      <p className="mt-0.5 text-xs text-muted">{iss.detail}</p>
                    </div>
                    <span className="shrink-0 rounded-full border border-hairline px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                      {CAT_LABEL[iss.category] ?? iss.category}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
