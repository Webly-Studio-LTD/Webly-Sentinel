import { NextResponse } from "next/server";
import { getBrand, getSiteFor, insertDraft, listSiteDrafts } from "@/lib/console-db";
import { generateJson } from "@/lib/llm";
import { currentUser } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const SYSTEM = `You are a senior SEO content writer. You write clear, useful, non-fluffy articles that target a specific long-tail keyword without keyword stuffing, in the site's own brand voice. Output STRICT JSON only — no prose, no markdown fences.`;

export async function GET(_req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });
  return NextResponse.json({ drafts: await listSiteDrafts(site.id) });
}

/** Generate a brand-voice article draft for a target keyword. */
export async function POST(req: Request, props: { params: Promise<{ siteId: string }> }) {
  const params = await props.params;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const site = await getSiteFor(user.id, params.siteId);
  if (!site) return NextResponse.json({ error: "Site not found" }, { status: 404 });

  let keyword: unknown;
  try {
    ({ keyword } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (typeof keyword !== "string" || !keyword.trim() || keyword.length > 120) {
    return NextResponse.json({ error: "A target keyword is required" }, { status: 400 });
  }

  const brand = await getBrand(site.id);
  const userPrompt = `Write an SEO article draft for ${site.url}, targeting the keyword: "${keyword.trim()}"

BRAND VOICE (write as this brand):
Summary: ${brand?.summary ?? "(unknown)"}
Positioning: ${brand?.positioning ?? "(unknown)"}
Audience: ${brand?.audience ?? "(unknown)"}
Tone: ${brand?.tone ?? "clear, plain-spoken, confident"}

Rules:
- ~600 words, markdown paragraphs with a couple of ## subheadings.
- Specific and useful — the reader should learn something actionable.
- Mention the brand naturally at most once; this is content marketing, not an ad.

Return ONLY a JSON object:
{ "title": string, "metaDescription": string (<=155 chars), "body": string }`;

  try {
    const parsed = await generateJson<{ title: string; metaDescription: string; body: string }>(
      SYSTEM,
      userPrompt,
    );
    for (const key of ["title", "metaDescription", "body"] as const) {
      if (typeof parsed[key] !== "string" || !parsed[key].trim()) {
        throw new Error(`Model reply is missing "${key}" — try again`);
      }
    }
    const draft = await insertDraft(site.id, {
      title: parsed.title.trim(),
      body: parsed.body.trim(),
      meta_description: parsed.metaDescription.trim(),
      target_keyword: keyword.trim(),
    });
    return NextResponse.json({ draft });
  } catch (err) {
    console.error("[console:drafts]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed" },
      { status: 502 },
    );
  }
}
