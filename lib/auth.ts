// Session auth for the standalone Sentinel app.
// The session cookie value is an HMAC derived from SENTINEL_ADMIN_PASSWORD —
// change the password and every existing session is invalidated.
// Uses Web Crypto so the same code runs in middleware (edge) and routes (node).

export const SESSION_COOKIE = "sentinel_session";

const SESSION_SALT = "sentinel-session-v1";

export async function sessionToken(): Promise<string | null> {
  const password = process.env.SENTINEL_ADMIN_PASSWORD;
  if (!password) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(SESSION_SALT));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
