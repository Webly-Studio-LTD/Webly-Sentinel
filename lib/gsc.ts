// Google Search Console via the official googleapis client (OAuth2 + refresh).
// Server-side only. Tokens are stored locally by lib/store.ts (tonight-local slice).

import { google } from "googleapis";

const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";

export interface GscRow {
  keys?: string[] | null;
  clicks?: number | null;
  impressions?: number | null;
  ctr?: number | null;
  position?: number | null;
}

function redirectUri(): string {
  return process.env.GSC_REDIRECT_URI ?? "http://localhost:3000/api/gsc/callback";
}

export function isGscConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GSC_SITE_URL,
  );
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

/** Run a Search Analytics query for the configured property. */
export async function queryAnalytics(
  refreshToken: string,
  body: {
    startDate: string;
    endDate: string;
    dimensions: string[];
    rowLimit?: number;
  },
): Promise<GscRow[]> {
  const auth = oauthClient();
  auth.setCredentials({ refresh_token: refreshToken });
  const webmasters = google.webmasters({ version: "v3", auth });
  const res = await webmasters.searchanalytics.query({
    siteUrl: process.env.GSC_SITE_URL!,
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
