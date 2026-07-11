import Link from "next/link";
import type { PerfRow } from "@/lib/console-db";

function color(v: number | null): string {
  if (v == null) return "rgb(var(--c-muted))";
  if (v >= 90) return "rgb(var(--c-good))";
  if (v >= 50) return "rgb(var(--c-warn))";
  return "rgb(var(--c-bad))";
}

/** Compact site-speed summary for the dashboard overview. */
export default function PerfBadge({
  perf,
  href,
}: {
  perf: PerfRow | null;
  href: string;
}) {
  const cells: [string, number | null][] = perf
    ? [
        ["Speed", perf.performance],
        ["Accessibility", perf.accessibility],
        ["Best practices", perf.best_practices],
        ["SEO health", perf.seo],
      ]
    : [];

  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-4 rounded-lg border border-hairline bg-card px-5 py-4 shadow-sm transition-colors hover:border-signal/50"
    >
      {perf ? (
        <>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {cells.map(([label, v]) => (
              <div key={label}>
                <span className="font-mono text-lg font-semibold" style={{ color: color(v) }}>
                  {v ?? "—"}
                </span>
                <span className="ml-1.5 font-mono text-[9px] uppercase tracking-[0.15em] text-muted">
                  {label}
                </span>
              </div>
            ))}
          </div>
          <span aria-hidden className="shrink-0 font-mono text-xs text-signal">
            →
          </span>
        </>
      ) : (
        <>
          <p className="text-sm text-muted">
            Run a site-speed test to see how fast your site loads.
          </p>
          <span aria-hidden className="shrink-0 font-mono text-xs text-signal">
            →
          </span>
        </>
      )}
    </Link>
  );
}
