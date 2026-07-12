"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ChangeRow } from "@/lib/console-db";

const KIND_LABEL: Record<ChangeRow["kind"], string> = {
  meta: "Fix",
  title: "Fix",
  link: "Link",
  content: "Content",
  llms_txt: "AI file",
};

function fmtDateTime(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ChangeCard({
  siteId,
  change,
  apiBase = "/api/console",
}: {
  siteId: string;
  change: ChangeRow;
  apiBase?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function act(action: "approve" | "revert" | "dismiss") {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${apiBase}/sites/${siteId}/changes/${change.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error((await res.json())?.error ?? "Action failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
      setBusy(false);
    }
  }

  const pending = change.status === "pending";
  const revertable = change.status === "published" || change.status === "approved";

  return (
    <li className="rounded-lg border border-hairline bg-card shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="rounded-sm border border-signal/40 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] text-signal">
            {KIND_LABEL[change.kind]}
            {KIND_LABEL[change.kind].toLowerCase() !== change.kind ? ` · ${change.kind}` : ""}
          </span>
          {change.source === "auto" && (
            <span className="rounded-sm border border-warn/50 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] text-warn">
              auto
            </span>
          )}
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
            {change.target ?? ""}
          </span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
          {change.status === "pending" && `proposed ${fmtDateTime(change.created_at)}`}
          {change.status === "approved" && `queued ${fmtDateTime(change.approved_at)} — waiting for plugin`}
          {change.status === "published" && `published ${fmtDateTime(change.published_at)}`}
          {change.status === "revert_requested" && "revert queued — waiting for plugin"}
          {change.status === "reverted" && `reverted ${fmtDateTime(change.reverted_at)}`}
        </span>
      </div>

      {/* The diff — this is the trust surface */}
      <div className="px-5 py-4">
        {change.diff?.label && <p className="mb-3 text-sm text-ink/80">{change.diff.label}</p>}
        <div className="space-y-1.5 overflow-x-auto">
          <p className="rounded-md bg-bad/5 px-3 py-2 font-mono text-xs leading-relaxed text-bad">
            − {change.diff?.removed ?? JSON.stringify(change.before)}
          </p>
          <p className="rounded-md bg-good/5 px-3 py-2 font-mono text-xs leading-relaxed text-good">
            + {change.diff?.added ?? JSON.stringify(change.after)}
          </p>
        </div>
      </div>

      {(pending || revertable) && (
        <div className="flex items-center justify-between gap-3 border-t border-hairline px-5 py-3">
          <span className="font-mono text-xs text-warn">{error}</span>
          <div className="flex gap-2">
            {pending && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => act("dismiss")}
                  className="rounded-md border border-ink/15 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.15em] text-muted transition-colors hover:border-ink/40 hover:text-ink disabled:opacity-50"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => act("approve")}
                  className="rounded-md bg-ink px-4 py-2 font-mono text-[10px] uppercase tracking-[0.15em] text-paper transition-colors hover:bg-panel disabled:opacity-50"
                >
                  {busy ? "…" : "Schedule"}
                </button>
              </>
            )}
            {revertable && (
              <button
                type="button"
                disabled={busy}
                onClick={() => act("revert")}
                className="rounded-md border border-warn/50 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.15em] text-warn transition-colors hover:border-warn disabled:opacity-50"
              >
                {busy ? "…" : "Revert"}
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
