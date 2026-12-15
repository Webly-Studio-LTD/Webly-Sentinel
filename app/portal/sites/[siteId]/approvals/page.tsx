import Link from "next/link";
import ChangeCard from "@/components/console/ChangeCard";
import AutoApproveToggle from "@/components/portal/AutoApproveToggle";
import { getSettings, listChanges } from "@/lib/console-db";
import { requireClientSite } from "@/lib/portal-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PortalApprovals(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireClientSite(params.siteId);
  const [settings, changes] = await Promise.all([getSettings(site.id), listChanges(site.id)]);

  const pending = changes.filter((c) => c.status === "pending");
  const history = changes.filter((c) => c.status !== "pending");

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Changes</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          Every SEO fix and blog post, before and after. Approve the ones you want live, or turn on
          auto-approve to let them publish as they&apos;re made.
        </p>
      </header>

      <div className="mb-8">
        <AutoApproveToggle
          siteId={site.id}
          initialAutoApprove={!settings.master_lock}
          autoPaused={settings.auto_paused}
        />
      </div>

      <section>
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          Waiting for you ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed border-hairline px-6 py-10 text-center">
            <p className="text-sm text-muted">
              Nothing waiting. New improvements will show up here.
            </p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {pending.map((c) => (
              <ChangeCard key={c.id} siteId={site.id} change={c} apiBase="/api/portal" />
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          History ({history.length})
        </h2>
        {history.length === 0 ? (
          <p className="mt-4 font-mono text-xs text-muted">Nothing published or reverted yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {history.map((c) => (
              <ChangeCard key={c.id} siteId={site.id} change={c} apiBase="/api/portal" />
            ))}
          </ul>
        )}
      </section>

      <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
        Questions about a change? <Link href="/portal" className="text-signal">Contact your Webly team</Link>.
      </p>
    </main>
  );
}
