export type Threat = "high" | "medium" | "low";
export type Difficulty = "low" | "medium" | "high";

export interface Competitor {
  name: string;
  domain: string;
  reason: string; // why they compete for THIS site's intent, specifically
  threat: Threat;
}

export interface KeywordGap {
  keyword: string;
  whyItMatters: string;
  estMonthlyVolume: number; // ESTIMATE, label as such in UI
}

export interface ContentIdea {
  title: string; // e.g. "Best Gamified Driving App For Commuters"
  targetKeyword: string;
  intent: string; // informational / commercial / navigational
  estMonthlyTraffic: number; // ESTIMATE
  difficulty: Difficulty;
}

export interface Teardown {
  domain: string;
  brandSummary: string; // what Sentinal understood about the business
  positioning: string; // one-line market position
  audience: string; // who they're for
  competitors: Competitor[]; // 4–6
  keywordGaps: KeywordGap[]; // 5–8
  contentIdeas: ContentIdea[]; // 5–8
  quickWins: string[]; // 3–5 concrete on-page fixes spotted from the scrape
  opportunityScore: number; // 0–100
  estMonthlyTrafficUplift: number; // headline number (clearly labelled "estimated ceiling")
  fetchFailed?: boolean;
}
