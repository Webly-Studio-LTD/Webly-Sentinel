// AI search visibility (GEO/AEO). Measures whether an LLM, answering the kind
// of buyer questions a customer would ask, surfaces this brand — the same thing
// tools like BabyLoveGrowth's "Prompt Analysis" report. We use Claude's own
// knowledge as the proxy for what an AI assistant (ChatGPT/Perplexity/Gemini)
// would recommend; the panel labels it as such, so it never overclaims.

import { generateJson } from "./llm";
import { normalizeDomain } from "./scrape";
import {
  getBrand,
  latestAiVisibility,
  saveAiVisibility,
  type AiVisibilityPrompt,
  type AiVisibilityRow,
  type BrandRow,
  type SiteRow,
} from "./console-db";
import { MODEL } from "./anthropic";

const DEFAULT_PROMPT_COUNT = 6;

interface AnalysisResult {
  prompts: {
    prompt: string;
    intent: string;
    mentioned: boolean;
    brands: string[]; // brands the model would name in its answer
    sources: string[]; // source domains the model would likely cite
  }[];
}

const SYSTEM = `You are an AI-search-visibility analyst (GEO/AEO). You are given a brand and a set of buyer questions. For EACH question, imagine how a helpful AI assistant (like ChatGPT, Perplexity or Gemini) would answer it today from its own knowledge — which specific companies/brands it would name, and which website domains it would most likely cite as sources. Judge honestly: a small or new brand usually will NOT appear. Output STRICT JSON only, no prose, no markdown fences.`;

function normBrandNames(brand: BrandRow | null, domain: string): string[] {
  const names = new Set<string>();
  const bare = normalizeDomain(domain).replace(/^www\./, "");
  names.add(bare);
  names.add(bare.split(".")[0]); // "web-ly" from "web-ly.co.uk"
  if (brand?.summary) {
    // First capitalised token of the summary is often the brand name.
    const m = brand.summary.match(/^([A-Z][A-Za-z0-9&.-]+)/);
    if (m) names.add(m[1].toLowerCase());
  }
  return Array.from(names).filter((n) => n.length >= 2);
}

/** Ask Claude to generate realistic buyer-intent prompts for this brand. */
async function generatePrompts(
  brand: BrandRow | null,
  domain: string,
  count: number,
): Promise<{ prompt: string; intent: string }[]> {
  const focus = (brand?.focus_keywords ?? []).join(", ");
  const user = `Brand domain: ${domain}
What they do: ${brand?.summary ?? "(unknown — infer from the domain)"}
Audience: ${brand?.audience ?? "(unknown)"}
Focus keywords: ${focus || "(none)"}

Write ${count} distinct questions a potential customer would type into ChatGPT or Google when they are close to buying in this space — the kind of question where an AI assistant would recommend specific brands. Vary the intent across: Awareness, Consideration, Evaluation, Research. Do NOT mention this brand by name in the questions (we are testing whether the AI surfaces it unprompted).

Return ONLY a JSON array: [{ "prompt": string, "intent": "Awareness"|"Consideration"|"Evaluation"|"Research" }]`;

  const raw = await generateJson<{ prompt: string; intent: string }[]>(SYSTEM, user);
  return (Array.isArray(raw) ? raw : [])
    .filter((p) => typeof p?.prompt === "string" && p.prompt.trim())
    .slice(0, count)
    .map((p) => ({ prompt: p.prompt.trim(), intent: String(p.intent || "Research") }));
}

/** Run the visibility analysis for a set of prompts in a single batched call. */
async function analyse(
  prompts: { prompt: string; intent: string }[],
  brandNames: string[],
  domain: string,
): Promise<AnalysisResult> {
  const user = `Brand we are testing for: ${domain}
Also counts as a mention if the answer names any of: ${brandNames.join(", ")}

Questions:
${prompts.map((p, i) => `${i + 1}. [${p.intent}] ${p.prompt}`).join("\n")}

For each question, decide whether a current AI assistant answering from its own knowledge would name the brand above. Return ONLY JSON:
{ "prompts": [ { "prompt": string, "intent": string, "mentioned": boolean, "brands": string[], "sources": string[] } ] }
- "brands": the actual companies/brands the assistant would name (2–5), most prominent first.
- "sources": the website domains it would most likely cite (bare domains, e.g. "etsy.com").
- "mentioned": true ONLY if the tested brand would genuinely appear. Be strict.`;

  const raw = await generateJson<AnalysisResult>(SYSTEM, user);
  return { prompts: Array.isArray(raw?.prompts) ? raw.prompts : [] };
}

function tally(items: string[]): { name: string; count: number }[] {
  const m = new Map<string, number>();
  for (const raw of items) {
    const k = raw.trim().toLowerCase();
    if (!k) continue;
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return Array.from(m.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Generate prompts, measure the brand's AI-search visibility, persist a snapshot
 * and return it. Throws if the model calls fail (no API credits, etc.).
 */
export async function refreshAiVisibility(
  site: SiteRow,
  promptCount = DEFAULT_PROMPT_COUNT,
): Promise<AiVisibilityRow> {
  const domain = normalizeDomain(site.url).replace(/^www\./, "");
  const brand = await getBrand(site.id);
  const brandNames = normBrandNames(brand, domain);

  const generated = await generatePrompts(brand, domain, promptCount);
  if (!generated.length) throw new Error("Could not generate any prompts to test");

  const analysis = await analyse(generated, brandNames, domain);

  // Reconcile the model's per-prompt result back onto the prompts we generated,
  // matching by order (the batch preserves it) with a text fallback.
  const prompts: AiVisibilityPrompt[] = generated.map((g, i) => {
    const a = analysis.prompts[i] ?? analysis.prompts.find((x) => x.prompt === g.prompt);
    return { prompt: g.prompt, intent: g.intent, mentioned: Boolean(a?.mentioned) };
  });

  const mentions = prompts.filter((p) => p.mentioned).length;
  const visibilityScore = prompts.length ? Math.round((mentions / prompts.length) * 100) : 0;

  // Aggregate competing brands (excluding ourselves) and cited sources.
  const isSelf = (name: string) =>
    brandNames.some((b) => name.toLowerCase().includes(b) || b.includes(name.toLowerCase()));
  const brandsMentioned = tally(analysis.prompts.flatMap((p) => p.brands ?? []))
    .filter((b) => !isSelf(b.name))
    .slice(0, 8);
  const topSources = tally(analysis.prompts.flatMap((p) => p.sources ?? []))
    .map((s) => ({ domain: s.name, count: s.count }))
    .slice(0, 8);

  await saveAiVisibility(site.id, {
    visibilityScore,
    prompts,
    brandsMentioned,
    topSources,
    engine: MODEL,
  });
  const saved = await latestAiVisibility(site.id);
  if (!saved) throw new Error("Saved AI-visibility snapshot could not be read back");
  return saved;
}
