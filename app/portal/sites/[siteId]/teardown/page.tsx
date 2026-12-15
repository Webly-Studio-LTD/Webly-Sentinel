import ReportView from "@/components/ReportView";
import PrintButton from "@/components/PrintButton";
import { latestSiteTeardown } from "@/lib/console-db";
import { requireClientSite } from "@/lib/portal-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PortalTeardown(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireClientSite(params.siteId);
  const teardown = await latestSiteTeardown(site.id);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12 print:max-w-none print:p-0">
      <header className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
            Your Sentinel report
          </h1>
        </div>
        {teardown && <PrintButton />}
      </header>

      {teardown ? (
        <div className="theme-light">
          <ReportView
            teardown={teardown.report}
            generatedAt={new Date(teardown.created_at).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          />
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-hairline px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Report on its way
          </p>
          <p className="mt-2 text-sm text-muted">
            Your Webly team is preparing your competitive SEO report.
          </p>
        </div>
      )}
    </main>
  );
}
