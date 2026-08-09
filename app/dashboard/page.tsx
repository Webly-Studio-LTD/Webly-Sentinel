"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { TeardownRow } from "@/lib/db";

const fmt = (n: number) => n.toLocaleString("en-US");
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

export default function Dashboard() {
  const router = useRouter();
  const [rows, setRows] = useState<TeardownRow[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null); // row with an action in flight

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/teardowns");
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Failed to load teardowns");
      setConfigured(data.configured);
      setRows(data.teardowns);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load teardowns");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDelete(row: TeardownRow) {
    if (!window.confirm(`Delete the ${fmtDate(row.created_at)} teardown of ${row.domain}?`)) return;
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/teardowns/${row.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json())?.error ?? "Delete failed");
      setRows((rs) => rs.filter((r) => r.id !== row.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRescan(row: TeardownRow) {
    setBusyId(row.id);
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain: row.domain }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Re-scan failed");
      if (data.id) router.push(`/report/${data.id}`);
      else load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Re-scan failed");
      setBusyId(null);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Webly / Sentinel
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-2 text-sm text-muted">Every teardown Sentinel has generated.</p>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <Link
            href="/search"
            className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-ink"
          >
            Search
          </Link>
          <Link
            href="/"
            className="rounded-md bg-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
          >
            + New teardown
          </Link>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-warn/50 bg-warn/5 px-4 py-3 font-mono text-xs text-ink"
        >
          <span className="mr-3 uppercase tracking-[0.2em] text-warn">Error</span>
          {error}
        </div>
      )}

      {!configured && !loading && (
        <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Storage not configured
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Add <span className="font-mono">SUPABASE_SERVICE_ROLE_KEY</span> to{" "}
            <span className="font-mono">.env.local</span> to start saving teardowns. Scans still
            work — they just aren&apos;t kept.
          </p>
        </div>
      )}

      {loading && (
        <p className="animate-pulse font-mono text-xs text-muted" role="status">
          ▸ loading teardowns…
        </p>
      )}

      {configured && !loading && rows.length === 0 && !error && (
        <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            No teardowns yet
          </p>
          <p className="mt-2 text-sm text-muted">Run your first scan and it will appear here.</p>
        </div>
      )}

      {rows.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-ink/10 bg-white shadow-sm">
          <div className="hidden grid-cols-[1fr_90px_110px_110px_170px] gap-4 border-b border-ink/10 px-5 py-3 sm:grid">
            {["Domain", "Score", "Uplift est.", "Date", ""].map((h, i) => (
              <span
                key={i}
                className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted"
              >
                {h}
              </span>
            ))}
          </div>
          <ul className="divide-y divide-ink/10">
            {rows.map((row) => (
              <li
                key={row.id}
                className="grid grid-cols-1 gap-2 px-5 py-4 sm:grid-cols-[1fr_90px_110px_110px_170px] sm:items-baseline sm:gap-4"
              >
                <span className="min-w-0 break-all font-mono text-sm text-ink">
                  {row.domain}
                  {row.fetch_failed && (
                    <span
                      className="ml-2 font-mono text-[9px] uppercase tracking-[0.15em] text-muted"
                      title="Site could not be fetched — inferred from domain only"
                    >
                      inferred
                    </span>
                  )}
                </span>
                <span className="font-mono text-sm text-signal">{row.opportunity_score}</span>
                <span className="font-mono text-sm text-ink">
                  +{fmt(row.est_monthly_traffic_uplift)}
                  <span className="text-muted">/mo</span>
                </span>
                <span className="font-mono text-xs text-muted">{fmtDate(row.created_at)}</span>
                <span className="flex gap-2">
                  <Link
                    href={`/report/${row.id}`}
                    className="rounded-md border border-ink/20 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-ink/70 transition-colors hover:border-ink/40 hover:text-ink"
                  >
                    View
                  </Link>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => handleRescan(row)}
                    className="rounded-md border border-signal/40 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-signal transition-colors hover:border-signal disabled:opacity-50"
                  >
                    {busyId === row.id ? "Scanning…" : "Re-scan"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId !== null}
                    onClick={() => handleDelete(row)}
                    className="rounded-md border border-ink/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.15em] text-muted transition-colors hover:border-warn/60 hover:text-warn disabled:opacity-50"
                  >
                    Del
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
