"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ProposeButtonProps {
  siteId: string;
  endpoint: "propose-fixes" | "propose-links";
  label: string;
  busyLabel: string;
}

export function ProposeButton({ siteId, endpoint, label, busyLabel }: ProposeButtonProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function propose() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const res = await fetch(`/api/console/sites/${siteId}/${endpoint}`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Proposal failed");
      setNote(
        data.created > 0
          ? `${data.created} proposed${data.auto ? " (auto mode — already queued)" : ""}`
          : (data.note ?? "Nothing to propose"),
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Proposal failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {error && <span className="max-w-xs font-mono text-xs text-warn">{error}</span>}
      {note && <span className="font-mono text-xs text-good">{note}</span>}
      {busy && (
        <span className="animate-pulse font-mono text-xs text-muted" role="status">
          ▸ {busyLabel}
        </span>
      )}
      <button
        type="button"
        onClick={propose}
        disabled={busy}
        className="rounded-md bg-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-60"
      >
        {busy ? "Working…" : label}
      </button>
    </div>
  );
}

/** Back-compat default export used by the Approvals page. */
export default function ProposeFixesButton({ siteId }: { siteId: string }) {
  return (
    <ProposeButton
      siteId={siteId}
      endpoint="propose-fixes"
      label="Propose fixes"
      busyLabel="inspecting tags (~2 min)…"
    />
  );
}
