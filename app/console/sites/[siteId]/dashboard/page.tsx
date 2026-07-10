import Link from "next/link";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Interim P2 state — Phase 3 replaces this with the live simplified dashboard.
export default async function SiteDashboard({ params }: { params: { siteId: string } }) {
  const { site } = await requireSite(params.siteId);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Dashboard</h1>
      </header>
      <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
          Search data not connected
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted">
          Connect this site&apos;s Search Console property in Settings and the dashboard fills with
          real data.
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
