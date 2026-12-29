// Why a Claude call failed is said in a line, never as the prompt it was given
// (28 Dec 2026: an expired sign-in read as the start of the prompt). A stand-in
// `claude` first on the PATH fails each way. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { callClaudeCli, cliReason } from "../lib/claude-cli";

async function failing(script: string): Promise<string> {
  const bin = mkdtempSync(path.join(tmpdir(), "sentinel-claude-"));
  writeFileSync(path.join(bin, "claude"), `#!/bin/sh\n${script}\n`);
  chmodSync(path.join(bin, "claude"), 0o755);
  const before = process.env.PATH;
  process.env.PATH = `${bin}:${before}`;
  try {
    await callClaudeCli("You are an SEO strategist.", "Site: example.invalid");
    return "it worked";
  } catch (e) {
    return (e as Error).message;
  } finally {
    process.env.PATH = before;
  }
}

test("an expired sign-in is named, whichever way it's printed", async () => {
  const said = "Failed to authenticate: this login reached its time limit and cannot be renewed. Run `claude auth login` to sign in again";
  const want = "Claude CLI failed: its sign-in on this Mac has run out (run claude auth login)";
  assert.equal(await failing(`echo '${said}'; exit 1`), want);
  assert.equal(await failing(`echo '${said}' >&2; exit 1`), want);
  // A warning about this Mac's settings comes out on stderr first.
  assert.equal(await failing(`echo 'Permission deny rule: not matched' >&2; echo '${said}'; exit 1`), want);
  assert.equal(await failing("echo 'Not logged in · Please run /login'; exit 1"), want);
});

test("any other failure says what Claude said, or its exit code, and never the prompt", async () => {
  assert.equal(await failing("echo 'You have hit your limit, resets 3pm'; exit 1"), "Claude CLI failed: You have hit your limit, resets 3pm");
  assert.equal(await failing("echo 'Permission deny rule: not matched' >&2; echo 'You have hit your limit'; exit 1"), "Claude CLI failed: You have hit your limit");
  assert.equal(await failing("echo 'Failed to authenticate. API Error: 403'; exit 1"), "Claude CLI failed: Failed to authenticate. API Error: 403");
  assert.equal(await failing("exit 3"), "Claude CLI failed: it stopped with code 3 and gave no reason");
  assert.equal(await failing("exit 0"), "Claude CLI failed: Claude CLI returned empty output");
  assert.equal(cliReason({ killed: true, cmd: "claude -p You are", message: "Command failed: claude -p You are" }), "it timed out");
});
