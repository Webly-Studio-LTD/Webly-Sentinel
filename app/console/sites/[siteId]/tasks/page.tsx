import ActivityFeed from "@/components/ActivityFeed";
import { buildActivity } from "@/lib/activity";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function TasksSection(props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const { site } = await requireSite(params.siteId);
  const activity = await buildActivity(site.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Tasks</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          Everything Sentinel can do for this site — on-page fixes, internal links, and blog posts.
          Auto-detected items tick themselves off once live; completed work sinks to the bottom.
        </p>
      </header>
      <ActivityFeed siteId={site.id} initialItems={activity} apiBase="/api/console" />
    </main>
  );
}
