// Tonight-local storage: refresh token in .gsc-token.json (gitignored),
// article drafts in data/drafts.json. No database — v3 moves this to Supabase.

import { promises as fs } from "fs";
import path from "path";

const TOKEN_PATH = path.join(process.cwd(), ".gsc-token.json");
const DRAFTS_PATH = path.join(process.cwd(), "data", "drafts.json");

export interface ArticleDraft {
  id: string;
  title: string;
  keyword: string;
  metaDescription: string;
  body: string;
  status: "draft";
  createdAt: string;
}

export async function getRefreshToken(): Promise<string | null> {
  try {
    const raw = await fs.readFile(TOKEN_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed.refresh_token === "string" ? parsed.refresh_token : null;
  } catch {
    return null;
  }
}

export async function saveRefreshToken(token: string): Promise<void> {
  await fs.writeFile(TOKEN_PATH, JSON.stringify({ refresh_token: token }, null, 2), "utf8");
}

export async function listDrafts(): Promise<ArticleDraft[]> {
  try {
    const raw = await fs.readFile(DRAFTS_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addDraft(draft: ArticleDraft): Promise<void> {
  const drafts = await listDrafts();
  drafts.unshift(draft); // newest first
  await fs.mkdir(path.dirname(DRAFTS_PATH), { recursive: true });
  await fs.writeFile(DRAFTS_PATH, JSON.stringify(drafts, null, 2), "utf8");
}
