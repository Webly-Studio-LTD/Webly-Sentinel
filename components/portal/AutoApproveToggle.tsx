"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * The client's headline control. autoApprove = the inverse of master_lock:
 *   ON  → changes go live automatically
 *   OFF → changes wait for the client to approve them
 */
export default function AutoApproveToggle({
  siteId,
  initialAutoApprove,
  autoPaused,
}: {
  siteId: string;
  initialAutoApprove: boolean;
  autoPaused: boolean;
}) {
  const router = useRouter();
  const [autoApprove, setAutoApprove] = useState(initialAutoApprove);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function set(next: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/portal/sites/${siteId}/lock`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ autoApprove: next }),
      });
      if (!res.ok) throw new Error((await res.json())?.error ?? "Save failed");
      setAutoApprove(next);
      setConfirming(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-lg border border-hairline bg-card px-5 py-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-md">
          <h2 className="font-display text-lg font-semibold">Auto-approve changes</h2>
          <p className="mt-1 text-sm text-muted">
            {autoApprove
              ? "SEO fixes and new blog posts go live automatically as they're made."
              : "SEO fixes and new blog posts wait here for you to approve before they go live."}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span
            className={`font-mono text-[10px] uppercase tracking-[0.2em] ${
              autoApprove ? "text-good" : "text-muted"
            }`}
          >
            {autoApprove ? "Auto: on" : "Auto: off — you approve"}
          </span>
          {/* Toggle */}
          {autoApprove ? (
            <button
              type="button"
              role="switch"
              aria-checked
              disabled={busy}
              onClick={() => set(false)}
              className="mt-1 rounded-md border border-good/50 px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-good transition-colors hover:border-good disabled:opacity-50"
            >
              Turn auto off
            </button>
          ) : confirming ? (
            <div className="mt-1 flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => set(true)}
                className="rounded-md bg-signal px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper disabled:opacity-50"
              >
                Yes, auto-approve
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-md border border-hairline px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-muted"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              role="switch"
              aria-checked={false}
              disabled={busy}
              onClick={() => setConfirming(true)}
              className="mt-1 rounded-md border border-hairline px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-ink transition-colors hover:border-signal hover:text-signal disabled:opacity-50"
            >
              Turn auto on
            </button>
          )}
        </div>
      </div>

      {confirming && !autoApprove && (
        <p className="mt-4 rounded-md border border-warn/40 bg-warn/5 px-3 py-2 text-xs text-ink">
          With auto-approve on, changes to <strong>your live site</strong> publish without review.
          You can turn it off any time and revert anything from this page.
        </p>
      )}
      {autoPaused && (
        <p className="mt-4 rounded-md border border-warn/50 bg-warn/5 px-3 py-2 font-mono text-xs text-ink">
          <span className="mr-2 uppercase tracking-[0.15em] text-warn">Paused</span>
          Auto-approve paused itself after a burst of changes or a revert — turn it back on when
          you&apos;re ready.
        </p>
      )}
      {error && <p className="mt-3 font-mono text-xs text-warn">{error}</p>}
    </div>
  );
}
