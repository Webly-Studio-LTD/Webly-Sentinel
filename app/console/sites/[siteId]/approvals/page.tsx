import Link from "next/link";
import ChangeCard from "@/components/console/ChangeCard";
import ProposeFixesButton, { ProposeButton } from "@/components/console/ProposeFixesButton";
import { getSettings, listChanges } from "@/lib/console-db";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ApprovalsSection(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireSite(params.siteId);
  const [settings, changes] = await Promise.all([getSettings(site.id), listChanges(site.id)]);

  const pending = changes.filter((c) => c.status === "pending");
  const applied = changes.filter((c) => c.status !== "pending");

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Approvals</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ProposeButton
            siteId={site.id}
            endpoint="propose-links"
            label="Propose links"
            busyLabel="crawling + analysing (~3 min)…"
          />
          <ProposeFixesButton siteId={site.id} />
        </div>
      </header>

      {/* Master lock state, always visible here */}
      <Link
        href={`/console/sites/${site.id}/settings`}
        className={`mb-8 flex items-center justify-between gap-4 rounded-md border px-4 py-3 font-mono text-xs transition-colors ${
          settings.master_lock
            ? "border-good/40 text-good hover:border-good"
            : "border-warn/60 text-warn hover:border-warn"
        }`}
      >
        <span className="uppercase tracking-[0.2em]">
          Master lock: {settings.master_lock ? "on — every change needs your approval" : "OFF — auto mode"}
          {settings.auto_paused ? " (auto paused by kill switch)" : ""}
        </span>
        <span aria-hidden>→</span>
      </Link>

      <section>
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          Pending ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-ink/15 px-6 py-10 text-center">
            <p className="text-sm text-muted">
              Nothing waiting. “Propose fixes” inspects the site and queues improvements here.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {pending.map((c) => (
              <ChangeCard key={c.id} siteId={site.id} change={c} />
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          History ({applied.length})
        </h2>
        {applied.length === 0 ? (
          <p className="mt-4 font-mono text-xs text-muted">No published or reverted changes yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {applied.map((c) => (
              <ChangeCard key={c.id} siteId={site.id} change={c} />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
