// Small shared helper: ask Claude for strict JSON, parse defensively.
// Routes through the CLI fallback when USE_CLAUDE_CLI=1 (local dev).

import { callClaude } from "./anthropic";
import { callClaudeCli } from "./claude-cli";

export async function generateJson<T>(system: string, user: string): Promise<T> {
  const raw =
    process.env.USE_CLAUDE_CLI === "1"
      ? await callClaudeCli(system, user)
      : await callClaude(system, user);

  let text = raw.trim();
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fenced) text = fenced[1].trim();
  if (!text.startsWith("{") && !text.startsWith("[")) {
    const s = Math.min(
      ...["{", "["].map((c) => {
        const i = text.indexOf(c);
        return i === -1 ? Infinity : i;
      }),
    );
    const e = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
    if (!isFinite(s) || e <= s) throw new Error("Model did not return JSON");
    text = text.slice(s, e + 1);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error("Model returned malformed JSON — try again");
  }
}
