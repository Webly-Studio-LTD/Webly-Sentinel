import Link from "next/link";
import DashboardPanel from "@/components/console/DashboardPanel";
import PerfBadge from "@/components/PerfBadge";
import { getSettings, latestPerformance, listIssues } from "@/lib/console-db";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SiteDashboard(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireSite(params.siteId);

  if (!site.property_string) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12">
        <header className="mb-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Dashboard</h1>
        </header>
        <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Search data not connected
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Connect this site&apos;s Search Console property in Settings and the dashboard fills
            with real data.
          </p>
          <Link
            href={`/console/sites/${site.id}/settings`}
            className="mt-6 inline-block rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel"
          >
            Open Settings
          </Link>
        </div>
      </main>
    );
  }

  const [settings, issues, perf] = await Promise.all([
    getSettings(site.id),
    listIssues(site.id),
    latestPerformance(site.id, "mobile"),
  ]);
  const openIssues = ((issues ?? []) as { status: string }[]).filter(
    (i) => i.status !== "resolved",
  ).length;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-2 text-sm text-muted">
          Live Search Console data{settings.pro_view ? " · pro view on" : ""}.
        </p>
      </header>
      <div className="mb-8">
        <h2 className="mb-2 font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
          Site speed &amp; health
        </h2>
        <PerfBadge perf={perf} href={`/console/sites/${site.id}/performance`} />
      </div>
      <DashboardPanel
        siteId={site.id}
        siteUrl={site.url}
        proView={settings.pro_view}
        openIssues={openIssues}
      />
    </main>
  );
}
