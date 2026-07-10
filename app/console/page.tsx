import Link from "next/link";
import { MOCK_SITES } from "@/lib/mock-console";

export default function SitesIndex() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Sentinal</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Sites</h1>
          <p className="mt-2 text-sm text-muted">Every site Sentinal is watching.</p>
        </div>
        <button
          type="button"
          disabled
          title="Add-site flow arrives in Phase 2"
          className="shrink-0 cursor-not-allowed rounded-md bg-ink px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.2em] text-paper opacity-50"
        >
          + Add site
        </button>
      </header>

      <ul className="overflow-hidden rounded-lg border border-hairline bg-white shadow-sm">
        {MOCK_SITES.map((site, i) => (
          <li key={site.id} className={i > 0 ? "border-t border-hairline" : ""}>
            <Link
              href={`/console/sites/${site.id}/dashboard`}
              className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-signal"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    site.status === "healthy" ? "bg-good" : "bg-warn"
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm text-ink">{site.url}</p>
                  <p className="mt-0.5 truncate text-xs text-muted">{site.statusNote}</p>
                </div>
              </div>
              <span aria-hidden className="font-mono text-xs text-muted">
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.15em] text-muted">
        Phase 1 — hardcoded sites. Phase 2 wires auth + the add-site flow.
      </p>
    </main>
  );
}
