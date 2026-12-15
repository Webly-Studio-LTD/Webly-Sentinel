import ActivityFeed from "@/components/ActivityFeed";
import { buildActivity } from "@/lib/activity";
import { requireClientSite } from "@/lib/portal-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PortalTasks(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireClientSite(params.siteId);
  const activity = await buildActivity(site.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Your tasks</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          Everything Sentinel is doing for your site — SEO fixes, internal links, and blog posts.
          Each one ticks off automatically once it&apos;s live, and completed work moves to the
          bottom.
        </p>
      </header>
      <ActivityFeed siteId={site.id} initialItems={activity} apiBase="/api/portal" />
    </main>
  );
}
