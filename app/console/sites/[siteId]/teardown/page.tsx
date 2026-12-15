import ReportView from "@/components/ReportView";
import PrintButton from "@/components/PrintButton";
import RerunTeardown from "@/components/console/RerunTeardown";
import { latestSiteTeardown } from "@/lib/console-db";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function TeardownSection(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireSite(params.siteId);
  const teardown = await latestSiteTeardown(site.id);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-8 sm:py-12 print:max-w-none print:p-0">
      <header className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Teardown</h1>
        </div>
        <div className="flex items-center gap-3">
          {teardown && <PrintButton />}
          <RerunTeardown siteId={site.id} />
        </div>
      </header>

      {teardown ? (
        <div className="theme-light">{/* the report stays a light print artifact */}<ReportView
          teardown={teardown.report}
          generatedAt={new Date(teardown.created_at).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        />
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-ink/15 px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            No teardown yet
          </p>
          <p className="mt-2 text-sm text-muted">Run one with the button above.</p>
        </div>
      )}
    </main>
  );
}
