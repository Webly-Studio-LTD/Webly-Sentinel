"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RerunTeardown({ siteId }: { siteId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function rerun() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/console/sites/${siteId}/teardown`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Teardown failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Teardown failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {error && <span className="font-mono text-xs text-warn">{error}</span>}
      {loading && (
        <span className="animate-pulse font-mono text-xs text-muted" role="status">
          ▸ scanning (~2 min)…
        </span>
      )}
      <button
        type="button"
        onClick={rerun}
        disabled={loading}
        className="rounded-md border border-ink/20 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-ink/70 transition-colors hover:border-ink/40 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-60"
      >
        {loading ? "Re-scanning…" : "Re-run teardown"}
      </button>
    </div>
  );
}
