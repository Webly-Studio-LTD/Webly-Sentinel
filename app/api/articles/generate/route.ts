import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { callClaude } from "@/lib/anthropic";
import { callClaudeCli } from "@/lib/claude-cli";
import { addDraft, type ArticleDraft } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `You are a senior SEO content writer. You write clear, useful, non-fluffy articles that target a specific long-tail keyword without keyword stuffing. Output STRICT JSON only — no prose, no markdown fences.`;

export async function POST(req: Request) {
  let keyword: unknown;
  try {
    ({ keyword } = await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (typeof keyword !== "string" || !keyword.trim() || keyword.length > 120) {
    return NextResponse.json({ error: "A target keyword is required" }, { status: 400 });
  }

  const site = process.env.GSC_SITE_URL ?? "the site";
  const user = `Write a short SEO article draft for the website "${site}" targeting the keyword: "${keyword.trim()}"

Return ONLY a JSON object with this exact shape:
{
  "title": string,            // compelling article title containing or closely matching the keyword
  "metaDescription": string,  // <= 155 chars
  "body": string              // ~400 words, markdown paragraphs, helpful and specific, no fluff
}`;

  try {
    const raw =
      process.env.USE_CLAUDE_CLI === "1"
        ? await callClaudeCli(SYSTEM, user)
        : await callClaude(SYSTEM, user);

    const parsed = parseDraft(raw);
    const draft: ArticleDraft = {
      id: randomUUID(),
      title: parsed.title,
      keyword: keyword.trim(),
      metaDescription: parsed.metaDescription,
      body: parsed.body,
      status: "draft",
      createdAt: new Date().toISOString(),
    };
    await addDraft(draft);
    return NextResponse.json(draft);
  } catch (err) {
    console.error("[articles:generate]", err);
    const message = err instanceof Error ? err.message : "Generation failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

function parseDraft(raw: string): { title: string; metaDescription: string; body: string } {
  let text = raw.trim();
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fenced) text = fenced[1].trim();
  if (!text.startsWith("{")) {
    const s = text.indexOf("{");
    const e = text.lastIndexOf("}");
    if (s === -1 || e <= s) throw new Error("Model did not return JSON");
    text = text.slice(s, e + 1);
  }
  const data = JSON.parse(text);
  for (const key of ["title", "metaDescription", "body"] as const) {
    if (typeof data[key] !== "string" || !data[key].trim()) {
      throw new Error(`Model reply is missing "${key}" — try again`);
    }
  }
  return data;
}
