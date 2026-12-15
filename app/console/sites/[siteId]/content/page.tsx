import ContentPanel from "@/components/console/ContentPanel";
import { latestSiteTeardown, listSiteDrafts } from "@/lib/console-db";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function ContentSection(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireSite(params.siteId);
  const [drafts, teardown] = await Promise.all([
    listSiteDrafts(site.id),
    latestSiteTeardown(site.id),
  ]);

  // Content ideas from the teardown become one-click keyword suggestions
  const suggested =
    teardown?.report.contentIdeas.slice(0, 5).map((idea) => idea.targetKeyword) ?? [];

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Content</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          Article drafts written in this site&apos;s brand voice.
        </p>
      </header>
      <ContentPanel siteId={site.id} initialDrafts={drafts} suggestedKeywords={suggested} />
    </main>
  );
}
