"use client";

import { useState } from "react";

interface ScanFormProps {
  onScan: (domain: string) => void;
  loading: boolean;
}

export default function ScanForm({ onScan, loading }: ScanFormProps) {
  const [domain, setDomain] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = domain.trim();
    if (trimmed && !loading) onScan(trimmed);
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={loading}>
      <label
        htmlFor="domain"
        className="block font-mono text-[11px] uppercase tracking-[0.25em] text-muted"
      >
        Target domain
      </label>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          id="domain"
          name="domain"
          type="text"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="horizn-app.com"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          className="w-full rounded-md border border-ink/15 bg-white px-4 py-3 font-mono text-sm text-ink placeholder:text-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        />
        <button
          type="submit"
          disabled={loading}
          className="shrink-0 rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-60"
        >
          {loading ? "Scanning…" : "Run teardown"}
        </button>
      </div>
      {loading && (
        <p className="mt-3 animate-pulse font-mono text-xs text-muted" role="status">
          ▸ scanning target — ingest + analysis can take up to 2 minutes…
        </p>
      )}
    </form>
  );
}
