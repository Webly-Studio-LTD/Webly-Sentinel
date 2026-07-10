import { NextResponse } from "next/server";
import { getSiteByPluginToken, setChangeStatus, getChange } from "@/lib/console-db";

export const runtime = "nodejs";

interface AppliedResult {
  id: string;
  ok: boolean;
  applied: "published" | "reverted";
  wp_ref?: string; // e.g. post id the plugin touched
  error?: string;
}

/** The plugin reports back what it applied (or failed to). */
export async function POST(req: Request) {
  let token: unknown;
  let results: unknown;
  try {
    ({ token, results } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (typeof token !== "string" || !/^[0-9a-f-]{36}$/i.test(token)) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }
  const site = await getSiteByPluginToken(token);
  if (!site) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

  if (!Array.isArray(results)) {
    return NextResponse.json({ error: "results must be an array" }, { status: 400 });
  }

  let updated = 0;
  for (const r of results as AppliedResult[]) {
    if (typeof r?.id !== "string") continue;
    const change = await getChange(site.id, r.id);
    if (!change) continue;
    if (!r.ok) {
      console.error(`[plugin:applied] ${site.url} change ${r.id} failed: ${r.error ?? "unknown"}`);
      continue; // stays approved/revert_requested; will retry next poll
    }
    if (r.applied === "published" && change.status === "approved") {
      await setChangeStatus(site.id, change.id, "published");
      updated++;
    }
    if (r.applied === "reverted" && change.status === "revert_requested") {
      await setChangeStatus(site.id, change.id, "reverted");
      updated++;
    }
  }
  return NextResponse.json({ ok: true, updated });
}
