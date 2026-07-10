import type { SiteSignals } from "./scrape";

export const SYSTEM_PROMPT = `You are a senior SEO strategist producing a competitive teardown for a prospective client. You are precise and honest. You NEVER invent specific traffic figures as fact — all volume and traffic numbers are directional estimates a human should verify. Competitors must genuinely compete for the SAME search intent, not merely share a category word. Output STRICT JSON matching the schema you are given. No prose, no markdown, no code fences.`;

const SCHEMA = `{
  "brandSummary": string,      // 2-3 sentences: what this business is and does
  "positioning": string,       // one-line market position
  "audience": string,          // who they're for, specifically
  "competitors": [             // 4-6 entries
    {
      "name": string,
      "domain": string,
      "reason": string,        // why they compete for THIS site's search intent, specifically
      "threat": "high" | "medium" | "low"
    }
  ],
  "keywordGaps": [             // 5-8 entries
    {
      "keyword": string,
      "whyItMatters": string,
      "estMonthlyVolume": number   // integer, directional estimate
    }
  ],
  "contentIdeas": [            // 5-8 entries
    {
      "title": string,             // article title targeting a long-tail keyword
      "targetKeyword": string,
      "intent": "informational" | "commercial" | "navigational",
      "estMonthlyTraffic": number, // integer, directional estimate
      "difficulty": "low" | "medium" | "high"
    }
  ],
  "quickWins": [string],       // 3-5 concrete on-page fixes
  "opportunityScore": number,          // integer 0-100
  "estMonthlyTrafficUplift": number    // integer: sum of contentIdeas estMonthlyTraffic, framed as a ceiling
}`;

export function buildPrompt(
  domain: string,
  signals: SiteSignals | null,
): { system: string; user: string } {
  const signalBlock = signals
    ? `Here are the signals scraped from the site's homepage:

TITLE: ${signals.title || "(none)"}
META DESCRIPTION: ${signals.metaDescription || "(none)"}
HEADINGS (h1/h2):
${signals.headings.length ? signals.headings.map((h) => `- ${h}`).join("\n") : "(none found)"}
NAV LABELS: ${signals.navLabels.length ? signals.navLabels.join(" | ") : "(none found)"}
BODY EXCERPT (first ~2000 chars):
${signals.bodyExcerpt || "(empty)"}`
    : `The site could not be fetched (timeout or blocked). Infer the brand, positioning, and audience from the domain name alone, and be appropriately conservative in your claims.`;

  const user = `Produce an SEO competitive teardown for the website at the domain: ${domain}

${signalBlock}

Instructions:
- Infer the brand, positioning, and audience from the signals above${signals ? "" : " (or from the domain name, since the fetch failed)"}.
- List 4-6 REAL competitors. Each must genuinely compete for the same search intent — give a specific intent-overlap reason and a threat level.
- List 5-8 keyword gaps the site is plausibly missing, each with why it matters and an estimated monthly search volume (integer).
- List 5-8 content ideas as article titles targeting long-tail keywords, each with intent, an ESTIMATED monthly traffic integer, and a difficulty rating.
- List 3-5 quick wins based on what you actually observed in the scraped signals (missing meta description, thin title, missing H1, weak headings, etc.).${signals ? "" : " If no signals are available, suggest foundational on-page checks instead."}
- Set opportunityScore (0-100) reflecting how much untapped SEO opportunity exists.
- Set estMonthlyTrafficUplift to the sum of the contentIdeas traffic estimates (this is framed as a ceiling, not a promise).

Return ONLY a JSON object matching this schema exactly (no markdown fences, no commentary):

${SCHEMA}`;

  return { system: SYSTEM_PROMPT, user };
}
