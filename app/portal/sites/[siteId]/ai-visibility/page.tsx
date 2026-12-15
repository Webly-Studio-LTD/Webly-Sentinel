import AiVisibilityPanel from "@/components/AiVisibilityPanel";
import { latestAiVisibility } from "@/lib/console-db";
import { requireClientSite } from "@/lib/portal-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PortalAiVisibility(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireClientSite(params.siteId);
  const latest = await latestAiVisibility(site.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">AI Search</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          Whether ChatGPT, Perplexity and other AI assistants recommend your business when customers
          ask.
        </p>
      </header>
      <AiVisibilityPanel siteId={site.id} initial={latest} apiBase="/api/portal" siteUrl={site.url} />
    </main>
  );
}
