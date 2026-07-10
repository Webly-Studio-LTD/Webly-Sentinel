// The teardown pipeline, extracted so both surfaces share it:
//   - standalone: POST /api/analyze
//   - console:    add-site flow + per-site re-runs

import { callClaude } from "./anthropic";
import { callClaudeCli } from "./claude-cli";
import { buildPrompt } from "./prompt";
import { fetchSite, normalizeDomain } from "./scrape";
import type { Teardown } from "./types";

export function validateDomain(input: string): string {
  const domain = normalizeDomain(input);
  if (!/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(domain)) {
    throw new Error(`"${input}" doesn't look like a domain`);
  }
  return domain;
}

export async function runTeardown(domainInput: string): Promise<Teardown> {
  const domain = validateDomain(domainInput);
  const signals = await fetchSite(domain);
  const { system, user } = buildPrompt(domain, signals);
  const raw =
    process.env.USE_CLAUDE_CLI === "1"
      ? await callClaudeCli(system, user)
      : await callClaude(system, user);
  const parsed = parseTeardown(raw);
  return {
    ...parsed,
    domain,
    ...(signals === null ? { fetchFailed: true } : {}),
  };
}

/** Parse the model reply defensively: strip fences, slice to the outer object. */
export function parseTeardown(raw: string): Omit<Teardown, "domain" | "fetchFailed"> {
  let text = raw.trim();

  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fenced) text = fenced[1].trim();

  if (!text.startsWith("{")) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) throw new Error("Model did not return JSON");
    text = text.slice(start, end + 1);
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Model returned malformed JSON — try again");
  }

  for (const key of ["competitors", "keywordGaps", "contentIdeas", "quickWins"]) {
    if (!Array.isArray(data[key])) {
      throw new Error(`Model reply is missing "${key}" — try again`);
    }
  }
  if (typeof data.opportunityScore !== "number") {
    throw new Error('Model reply is missing "opportunityScore" — try again');
  }

  return data as unknown as Omit<Teardown, "domain" | "fetchFailed">;
}
