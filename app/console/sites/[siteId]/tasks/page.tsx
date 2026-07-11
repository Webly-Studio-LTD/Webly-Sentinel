import TaskList from "@/components/TaskList";
import { listTasks } from "@/lib/console-db";
import { requireSite } from "@/lib/console-helpers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function TasksSection({ params }: { params: { siteId: string } }) {
  const { site } = await requireSite(params.siteId);
  const tasks = await listTasks(site.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-8 sm:py-12">
      <header className="mb-6">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-muted">{site.url}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Tasks</h1>
        <p className="mt-2 max-w-lg text-sm text-muted">
          On-page SEO to-dos. The auto-detected ones tick themselves once Sentinal sees the fix
          live on the site — hit “Re-check now” any time.
        </p>
      </header>
      <TaskList siteId={site.id} initialTasks={tasks} apiBase="/api/console" allowAdd />
    </main>
  );
}
