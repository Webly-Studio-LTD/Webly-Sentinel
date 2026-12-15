import TechAuditPanel from "@/components/TechAuditPanel";
import { latestTechAudit } from "@/lib/console-db";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function TechAuditSection(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireSite(params.siteId);
  const latest = await latestTechAudit(site.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Technical audit</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          A single health score across Page Speed, SEO and AI-optimization, plus the crawlability
          files that let Google and ChatGPT read your site.
        </p>
      </header>
      <TechAuditPanel siteId={site.id} initial={latest} apiBase="/api/console" siteUrl={site.url} />
    </main>
  );
}
