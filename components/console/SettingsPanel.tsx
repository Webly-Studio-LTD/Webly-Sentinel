"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface SettingsPanelProps {
  siteId: string;
  siteUrl: string;
  propertyString: string | null;
  proView: boolean;
  masterLock: boolean;
  autoPaused: boolean;
  pluginToken: string;
}

export default function SettingsPanel(props: SettingsPanelProps) {
  const router = useRouter();
  const [properties, setProperties] = useState<string[]>([]);
  const [selected, setSelected] = useState(props.propertyString ?? "");
  const [proView, setProView] = useState(props.proView);
  const [masterLock, setMasterLock] = useState(props.masterLock);
  const [autoPaused, setAutoPaused] = useState(props.autoPaused);
  const [confirmDomain, setConfirmDomain] = useState("");
  const [showUnlockConfirm, setShowUnlockConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/console/gsc/properties")
      .then((r) => r.json())
      .then((d) => {
        const props_ = d.properties ?? [];
        setProperties(props_);
        // Suggest the property matching this site's domain
        if (!selected) {
          const guess = props_.find((p: string) => p.includes(props.siteUrl.replace(/^www\./, "")));
          if (guess) setSelected(guess);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function patch(body: Record<string, unknown>, successNote: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/console/sites/${props.siteId}/settings`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? "Save failed");
      setNotice(successNote);
      if (data.settings) {
        setProView(data.settings.pro_view);
        setMasterLock(data.settings.master_lock);
        setAutoPaused(data.settings.auto_paused);
      }
      router.refresh();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const card = "rounded-lg border border-hairline bg-white px-5 py-5 shadow-sm";
  const heading = "font-mono text-[11px] uppercase tracking-[0.25em] text-muted";

  return (
    <div className="max-w-2xl space-y-4">
      {(error || notice) && (
        <p role={error ? "alert" : "status"} className={`font-mono text-xs ${error ? "text-warn" : "text-good"}`}>
          {error ?? notice}
        </p>
      )}

      {/* ── Search Console ─────────────────────────────────────────────── */}
      <section className={card}>
        <h2 className={heading}>Search Console</h2>
        <p className="mt-2 text-sm text-muted">
          Pick the verified property for this site. If it&apos;s not listed, add{" "}
          <span className="break-all font-mono text-xs">
            webly-gsc-reader@webly-502020.iam.gserviceaccount.com
          </span>{" "}
          as a Restricted user on the property first.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            aria-label="Search Console property"
            className="w-full rounded-md border border-ink/15 bg-white px-3 py-2.5 font-mono text-xs text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            <option value="">— select property —</option>
            {properties.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy || !selected}
            onClick={() => patch({ property_string: selected }, "Search Console connected")}
            className="shrink-0 rounded-md bg-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel disabled:opacity-50"
          >
            {props.propertyString ? "Update" : "Connect"}
          </button>
        </div>
        {props.propertyString && (
          <p className="mt-3 font-mono text-xs text-good">connected · {props.propertyString}</p>
        )}
      </section>

      {/* ── Pro view ───────────────────────────────────────────────────── */}
      <section className={card}>
        <h2 className={heading}>Pro view</h2>
        <p className="mt-2 text-sm text-muted">
          Show raw Search Console detail (CTR, exact positions, full query table) on the
          dashboard. Off = the plain-English view your clients see.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={() => patch({ pro_view: !proView }, proView ? "Pro view off" : "Pro view on")}
          role="switch"
          aria-checked={proView}
          className={`mt-4 rounded-md border px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] transition-colors disabled:opacity-50 ${
            proView ? "border-signal text-signal" : "border-ink/20 text-ink/60 hover:text-ink"
          }`}
        >
          {proView ? "Pro view: on" : "Pro view: off"}
        </button>
      </section>

      {/* ── Master lock ────────────────────────────────────────────────── */}
      <section className={card}>
        <h2 className={heading}>Master lock</h2>
        <p className="mt-2 text-sm text-muted">
          <strong className="text-ink">Lock on (safe):</strong> every change waits in Approvals
          for your explicit publish. <strong className="text-ink">Lock off (auto):</strong> new
          changes publish with no review.
        </p>
        {autoPaused && (
          <p className="mt-3 rounded-md border border-warn/50 bg-warn/5 px-3 py-2 font-mono text-xs text-ink">
            <span className="mr-2 uppercase tracking-[0.15em] text-warn">Auto paused</span>
            The kill switch fired (too many changes, or a revert). Auto mode stays paused until
            you re-enable it.
          </p>
        )}
        {masterLock ? (
          showUnlockConfirm ? (
            <div className="mt-4 rounded-md border border-warn/50 bg-warn/5 px-4 py-4">
              <p className="text-sm text-ink">
                Auto mode publishes changes to <strong>{props.siteUrl}</strong> with no review.
                You&apos;re accountable for what goes live. Sentinal is beta.
              </p>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
                Type the domain to confirm
              </p>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={confirmDomain}
                  onChange={(e) => setConfirmDomain(e.target.value)}
                  placeholder={props.siteUrl}
                  className="w-full rounded-md border border-ink/15 bg-white px-3 py-2 font-mono text-xs text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-warn"
                />
                <button
                  type="button"
                  disabled={busy || confirmDomain.trim() !== props.siteUrl}
                  onClick={async () => {
                    const ok = await patch({ master_lock: false }, "Master lock OFF — auto mode live");
                    if (ok) {
                      setShowUnlockConfirm(false);
                      setConfirmDomain("");
                    }
                  }}
                  className="shrink-0 rounded-md bg-warn px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-ink disabled:opacity-40"
                >
                  Turn off
                </button>
                <button
                  type="button"
                  onClick={() => setShowUnlockConfirm(false)}
                  className="shrink-0 rounded-md border border-ink/20 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-ink/60"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => setShowUnlockConfirm(true)}
              className="mt-4 rounded-md border border-good/50 px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-good"
            >
              Lock: on (click to switch to auto)
            </button>
          )
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => patch({ master_lock: true }, "Master lock back ON")}
            className="mt-4 rounded-md border border-warn/60 px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-warn"
          >
            Lock: OFF — auto mode (click to re-lock)
          </button>
        )}
      </section>

      {/* ── WordPress plugin ───────────────────────────────────────────── */}
      <section className={card}>
        <h2 className={heading}>WordPress plugin</h2>
        <p className="mt-2 text-sm text-muted">
          Install the Sentinal Connector plugin (in the repo under{" "}
          <span className="font-mono text-xs">wordpress-plugin/</span>) and give it this site
          token. It polls Sentinal for approved changes — Sentinal never gets write access to
          your WordPress.
        </p>
        <p className="mt-3 break-all rounded-md bg-paper px-3 py-2 font-mono text-xs text-ink">
          {props.pluginToken}
        </p>
      </section>
    </div>
  );
}
