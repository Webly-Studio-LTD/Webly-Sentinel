// Google Search Console access. Two auth modes, in preference order:
//
//  1. SERVICE ACCOUNT (recommended, scales to client sites): a key file at
//     GSC_SERVICE_ACCOUNT_FILE (default ~/.config/webly/gsc-service-account.json).
//     The service account must be added as a Restricted user on each property
//     (Search Console → Settings → Users and permissions). One key, every site.
//  2. OAUTH (tonight-local fallback): GOOGLE_CLIENT_ID/SECRET + the consent flow,
//     refresh token stored locally by lib/store.ts.
//
// Server-side only.

import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { google } from "googleapis";
import { getRefreshToken } from "./store";

const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";

export interface GscRow {
  keys?: string[] | null;
  clicks?: number | null;
  impressions?: number | null;
  ctr?: number | null;
  position?: number | null;
}

export type GscAuthMode = "service_account" | "oauth";

// ── Service account ─────────────────────────────────────────────────────

function serviceAccountPath(): string {
  return (
    process.env.GSC_SERVICE_ACCOUNT_FILE ??
    path.join(os.homedir(), ".config", "webly", "gsc-service-account.json")
  );
}

/** Key material from GSC_SERVICE_ACCOUNT_JSON (deploys) or the key file (local). */
async function serviceAccountKey(): Promise<{ client_email: string; private_key: string } | null> {
  const fromEnv = process.env.GSC_SERVICE_ACCOUNT_JSON;
  if (fromEnv) {
    try {
      const key = JSON.parse(fromEnv);
      if (key.client_email && key.private_key) return key;
    } catch {
      // fall through to the file
    }
  }
  try {
    const raw = await fs.readFile(serviceAccountPath(), "utf8");
    const key = JSON.parse(raw);
    if (key.client_email && key.private_key) return key;
  } catch {
    // not configured
  }
  return null;
}

export async function serviceAccountEmail(): Promise<string | null> {
  return (await serviceAccountKey())?.client_email ?? null;
}

async function serviceAccountAuth() {
  const key = await serviceAccountKey();
  if (!key) return null;
  return new google.auth.JWT({
    email: key.client_email,
    key: key.private_key,
    scopes: [SCOPE],
  });
}

// ── OAuth fallback ──────────────────────────────────────────────────────

function redirectUri(): string {
  return process.env.GSC_REDIRECT_URI ?? "http://localhost:3000/api/gsc/callback";
}

function oauthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function oauthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    redirectUri(),
  );
}

export function authUrl(): string {
  return oauthClient().generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // always issue a refresh token
    scope: [SCOPE],
  });
}

export async function exchangeCode(code: string): Promise<string | null> {
  const { tokens } = await oauthClient().getToken(code);
  return tokens.refresh_token ?? null;
}

// ── Resolution ──────────────────────────────────────────────────────────

/** True when at least one auth mode COULD work (key file or OAuth client vars). */
export async function isGscConfigured(): Promise<boolean> {
  if (!process.env.GSC_SITE_URL) return false;
  if (await serviceAccountAuth()) return true;
  return oauthConfigured();
}

/** The usable auth right now, or null (e.g. OAuth configured but not yet consented). */
async function resolveAuth(): Promise<{ auth: unknown; mode: GscAuthMode } | null> {
  const sa = await serviceAccountAuth();
  if (sa) return { auth: sa, mode: "service_account" };
  if (oauthConfigured()) {
    const refreshToken = await getRefreshToken();
    if (refreshToken) {
      const client = oauthClient();
      client.setCredentials({ refresh_token: refreshToken });
      return { auth: client, mode: "oauth" };
    }
  }
  return null;
}

export async function currentAuthMode(): Promise<GscAuthMode | null> {
  return (await resolveAuth())?.mode ?? null;
}

/** All properties the current credentials can see. */
export async function listSites(): Promise<string[]> {
  const resolved = await resolveAuth();
  if (!resolved) return [];
  const webmasters = google.webmasters({ version: "v3", auth: resolved.auth as never });
  const res = await webmasters.sites.list({});
  return (res.data.siteEntry ?? [])
    .map((s) => s.siteUrl)
    .filter((s): s is string => Boolean(s));
}

/** Run a Search Analytics query for one property (defaults to GSC_SITE_URL). */
export async function queryAnalytics(
  body: {
    startDate: string;
    endDate: string;
    dimensions: string[];
    rowLimit?: number;
  },
  siteUrl?: string,
): Promise<GscRow[]> {
  const resolved = await resolveAuth();
  if (!resolved) throw new Error("No Search Console credentials available");
  const webmasters = google.webmasters({
    version: "v3",
    // googleapis' auth union type is awkward across JWT/OAuth2 — both are valid here
    auth: resolved.auth as never,
  });
  const res = await webmasters.searchanalytics.query({
    siteUrl: siteUrl ?? process.env.GSC_SITE_URL!,
    requestBody: body,
  });
  return (res.data.rows ?? []) as GscRow[];
}

/** GSC data lags ~2-3 days; windows end at today-3 on purpose. */
export function window28d(offsetDays = 0): { startDate: string; endDate: string } {
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 3 - offsetDays);
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 27);
  return { startDate: iso(start), endDate: iso(end) };
}
