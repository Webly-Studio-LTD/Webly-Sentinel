import Link from "next/link";
import { redirect } from "next/navigation";
import { listClientSites } from "@/lib/console-db";
import { requireClient } from "@/lib/portal-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PortalHome() {
  const user = await requireClient();
  const sites = await listClientSites(user.id);

  // One site is the common case — go straight in
  if (sites.length === 1) redirect(`/portal/sites/${sites[0].id}/dashboard`);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">Your sites</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Sentinel overview</h1>
      </header>

      {sites.length === 0 ? (
        <div className="rounded-lg border border-dashed border-hairline px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            No sites linked yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Your Webly team hasn&apos;t connected a site to your account yet. Get in touch and
            they&apos;ll link it.
          </p>
        </div>
      ) : (
        <ul className="overflow-hidden rounded-lg border border-hairline bg-card shadow-sm">
          {sites.map((site, i) => (
            <li key={site.id} className={i > 0 ? "border-t border-hairline" : ""}>
              <Link
                href={`/portal/sites/${site.id}/dashboard`}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-panel"
              >
                <span className="font-mono text-sm text-ink">{site.url}</span>
                <span aria-hidden className="font-mono text-xs text-muted">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
