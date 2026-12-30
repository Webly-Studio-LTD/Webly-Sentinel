// DEV-ONLY fallback: run the analysis through the local Claude Code CLI
// (billed to the user's Claude subscription) instead of the Anthropic API.
// Enabled by USE_CLAUDE_CLI=1 in .env.local. Never works on Vercel — the
// production path is lib/anthropic.ts.

import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

// Resolved candidates in order; homebrew path covers dev servers launched
// without the user's full shell PATH.
const CLI_CANDIDATES = ["claude", "/opt/homebrew/bin/claude", "/usr/local/bin/claude"];

function cleanEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  delete env.ANTHROPIC_AUTH_TOKEN;
  return env;
}

/**
 * Why a call failed, in a line. Node's own message is "Command failed: claude -p"
 * followed by the whole prompt, which hid the reason (28 Dec 2026: an expired
 * sign-in was reported as the start of the prompt). The CLI prints its reason as
 * its answer; what it prints to stderr can be a warning about something else.
 */
export function cliReason(err: unknown): string {
  const e = err as { killed?: boolean; code?: unknown; stdout?: unknown; stderr?: unknown; cmd?: unknown; message?: unknown };
  if (e?.killed) return "it timed out";
  const printed = [e?.stdout, e?.stderr].map((t) => String(t ?? "").replace(/\s+/g, " ").trim());
  const said = printed.find(Boolean) ?? "";
  if (/not logged in|login reached its time limit|please run \/login/i.test(said)) return "its sign-in on this Mac has run out (run claude auth login)";
  if (said) return said.slice(0, 200);
  // No output, and the message isn't the command line with the prompt in it.
  if (!e?.cmd && e?.message) return String(e.message).slice(0, 200);
  return `it stopped with code ${String(e?.code ?? "unknown")} and gave no reason`;
}

export async function callClaudeCli(system: string, user: string): Promise<string> {
  // -p (print) mode has no separate system-prompt channel across all CLI
  // versions, so fold the system prompt into the top of the prompt.
  const prompt = `${system}\n\n${user}`;

  let lastError: unknown;
  for (const bin of CLI_CANDIDATES) {
    try {
      const { stdout } = await execFileAsync(
        bin,
        ["-p", prompt, "--model", "sonnet", "--output-format", "text"],
        {
          timeout: 480_000, // CLI cold-start + a 2,000-word post can take several minutes
          maxBuffer: 10 * 1024 * 1024,
          // Strip API-key vars so the CLI uses the user's subscription login,
          // not the (possibly unfunded) key from .env.local.
          env: cleanEnv(),
        },
      );
      if (!stdout.trim()) throw new Error("Claude CLI returned empty output");
      return stdout;
    } catch (err) {
      // Only fall through to the next candidate if the binary wasn't found
      if ((err as NodeJS.ErrnoException).code === "ENOENT") {
        lastError = err;
        continue;
      }
      throw new Error(`Claude CLI failed: ${cliReason(err)}`);
    }
  }
  throw new Error(
    `Claude CLI not found (tried: ${CLI_CANDIDATES.join(", ")}) — install Claude Code or unset USE_CLAUDE_CLI. ${lastError instanceof Error ? lastError.message : ""}`,
  );
}
