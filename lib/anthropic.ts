// Anthropic Messages API via raw fetch — deliberately no SDK (see build brief).
// Server-side only: never import this from a client component.

// Swappable in one place. If the API ever rejects this string, check the current
// model list at https://docs.claude.com/en/docs/about-claude/models
export const MODEL = "claude-sonnet-5";

const API_URL = "https://api.anthropic.com/v1/messages";
const MAX_TOKENS = 4000;

interface AnthropicResponse {
  content?: Array<{ type: string; text?: string }>;
  stop_reason?: string;
}

/** Send a system + user prompt to Claude, return the raw text reply. */
export async function callClaude(system: string, user: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY is not set — add it to .env.local");
  }

  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Anthropic API ${res.status}: ${body.slice(0, 400)}`);
  }

  const data = (await res.json()) as AnthropicResponse;

  if (data.stop_reason === "max_tokens") {
    throw new Error("Model reply was truncated (max_tokens) — try again");
  }

  const text = data.content?.find((b) => b.type === "text")?.text;
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Unexpected Anthropic response shape (no text block)");
  }
  return text;
}
