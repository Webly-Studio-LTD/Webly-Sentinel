import DashboardPanel from "@/components/console/DashboardPanel";
import AutoApproveToggle from "@/components/portal/AutoApproveToggle";
import PerfBadge from "@/components/PerfBadge";
import { getSettings, latestPerformance, listChanges } from "@/lib/console-db";
import { requireClientSite } from "@/lib/portal-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PortalDashboard(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireClientSite(params.siteId);
  const [settings, changes, perf] = await Promise.all([
    getSettings(site.id),
    listChanges(site.id),
    latestPerformance(site.id, "mobile"),
  ]);
  const pending = changes.filter((c) => c.status === "pending").length;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
          How you&apos;re doing on Google
        </h1>
      </header>

      {/* The client's headline control */}
      <div className="mb-8">
        <AutoApproveToggle
          siteId={site.id}
          initialAutoApprove={!settings.master_lock}
          autoPaused={settings.auto_paused}
        />
        {settings.master_lock && pending > 0 && (
          <p className="mt-2 font-mono text-xs text-signal">
            {pending} change{pending === 1 ? "" : "s"} waiting for your approval → Changes tab
          </p>
        )}
      </div>

      {/* Site speed at a glance */}
      <div className="mb-8">
        <h2 className="mb-2 font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          Site speed &amp; health
        </h2>
        <PerfBadge perf={perf} href={`/portal/sites/${site.id}/performance`} />
      </div>

      {site.property_string ? (
        <DashboardPanel
          siteId={site.id}
          siteUrl={site.url}
          proView={false} /* clients get the clean view, not raw GSC */
          openIssues={0}
          apiBase="/api/portal"
        />
      ) : (
        <div className="rounded-lg border border-dashed border-hairline px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Search data connecting
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Your Webly team is still linking this site to Google Search Console. Your numbers will
            appear here shortly.
          </p>
        </div>
      )}
    </main>
  );
}
