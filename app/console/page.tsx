import Link from "next/link";
import { listSitesFor } from "@/lib/console-db";
import { requireOperator } from "@/lib/console-helpers";
import { buildActivity } from "@/lib/activity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SitesIndex() {
  const user = await requireOperator();
  const sites = await listSitesFor(user.id);
  const openCounts = await Promise.all(
    sites.map((site) =>
      buildActivity(site.id).then((items) => items.filter((i) => i.status !== "done").length),
    ),
  );

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Sentinel</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Sites</h1>
          <p className="mt-2 text-sm text-muted">Every site Sentinel is watching.</p>
        </div>
        <Link
          href="/console/add-site"
          className="shrink-0 rounded-md bg-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel focus:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
        >
          + Add site
        </Link>
      </header>

      {sites.length === 0 ? (
        <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            No sites yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Add your first site — Sentinel will run its teardown and start watching it.
          </p>
          <Link
            href="/console/add-site"
            className="mt-6 inline-block rounded-md bg-ink px-6 py-3 font-mono text-xs uppercase tracking-[0.2em] text-paper transition-colors hover:bg-panel"
          >
            Add your first site
          </Link>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-lg border border-hairline bg-card shadow-sm">
          {sites.map((site, i) => (
            <li key={site.id} className={i > 0 ? "border-t border-hairline" : ""}>
              <Link
                href={`/console/sites/${site.id}/tasks`}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      site.gsc_connected ? "bg-good" : "bg-warn"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm text-ink">{site.url}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {site.gsc_connected
                        ? "Search data connected"
                        : "Not connected to Search Console yet"}
                      {site.wp_connected ? " · WordPress linked" : ""}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {openCounts[i] > 0 ? (
                    <span className="rounded-full bg-warn/15 px-2.5 py-1 font-mono text-[11px] text-warn">
                      {openCounts[i]} open
                    </span>
                  ) : (
                    <span className="rounded-full bg-good/15 px-2.5 py-1 font-mono text-[11px] text-good">
                      all clear
                    </span>
                  )}
                  <span aria-hidden className="font-mono text-xs text-muted">
                    →
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
