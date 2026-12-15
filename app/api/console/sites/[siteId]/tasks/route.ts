import { NextResponse } from "next/server";
import { addManualTask, getSiteFor, listTasks, setTaskStatus } from "@/lib/console-db";
import { recheckTasks } from "@/lib/task-service";
import { buildActivity } from "@/lib/activity";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";

async function guard(userId: string | undefined, siteId: string) {
  if (!userId) return { error: "Unauthorised" as const, status: 401 as const };
  const site = await getSiteFor(userId, siteId);
  if (!site) return { error: "Site not found" as const, status: 404 as const };
  return { site };
}

export async function GET(_req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  const g = await guard(user?.id, params.siteId);
  if ("error" in g) return NextResponse.json({ error: g.error }, { status: g.status });
  return NextResponse.json({ tasks: await listTasks(g.site.id) });
}

/** action: "recheck" (re-scan + auto-resolve) | "add" (manual task) | "toggle" */
export async function POST(req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  const g = await guard(user?.id, params.siteId);
  if ("error" in g) return NextResponse.json({ error: g.error }, { status: g.status });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  try {
    if (body.action === "recheck") {
      const result = await recheckTasks(g.site.id, g.site.url);
      return NextResponse.json({ ...result, tasks: await listTasks(g.site.id), activity: await buildActivity(g.site.id) });
    }
    if (body.action === "add" && typeof body.title === "string" && body.title.trim()) {
      await addManualTask(g.site.id, body.title.trim().slice(0, 200));
      return NextResponse.json({ tasks: await listTasks(g.site.id) });
    }
    if (
      body.action === "toggle" &&
      typeof body.taskId === "string" &&
      (body.status === "open" || body.status === "done")
    ) {
      await setTaskStatus(g.site.id, body.taskId, body.status);
      return NextResponse.json({ tasks: await listTasks(g.site.id) });
    }
    return NextResponse.json({ error: "Unknown or invalid action" }, { status: 400 });
  } catch (err) {
    console.error("[console:tasks]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Task action failed" },
      { status: 502 },
    );
  }
}
