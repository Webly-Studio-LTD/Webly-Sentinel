import PerformancePanel from "@/components/PerformancePanel";
import { latestPerformance } from "@/lib/console-db";
import { requireClientSite } from "@/lib/portal-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PortalPerformance(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireClientSite(params.siteId);
  const latest = await latestPerformance(site.id, "mobile");

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Speed &amp; health</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          How fast your site loads on Google&apos;s scale, and what&apos;s slowing it down.
        </p>
      </header>
      <PerformancePanel siteId={site.id} initial={latest} apiBase="/api/portal" siteUrl={site.url} />
    </main>
  );
}
