// Phase 1 only — hardcoded console data so the shell can be designed
// before auth/DB wiring (Phase 2) and live GSC (Phase 3).

export interface MockSite {
  id: string;
  url: string;
  status: "healthy" | "attention";
  statusNote: string; // plain-English, no Google vocabulary
  leadSentence: string; // the generated headline for the simple dashboard
  seen: number; // impressions
  seenDeltaPct: number;
  visited: number; // clicks
  visitedDeltaPct: number;
  position: number;
  prevPosition: number;
  topQueries: { query: string; visits: number }[];
  nudge: string; // the insight line that links to Approvals
}

export const MOCK_SITES: MockSite[] = [
  {
    id: "web-ly-co-uk",
    url: "web-ly.co.uk",
    status: "attention",
    statusNote: "Seen a lot, rarely visited — ranking too deep",
    leadSentence: "Google is showing you to people — they just aren't clicking yet.",
    seen: 4692,
    seenDeltaPct: 38,
    visited: 3,
    visitedDeltaPct: 50,
    position: 69.3,
    prevPosition: 74.1,
    topQueries: [
      { query: "web-ly", visits: 2 },
      { query: "web design reading", visits: 1 },
      { query: "small business website berkshire", visits: 0 },
      { query: "qr code menu for restaurants", visits: 0 },
      { query: "how much does a website cost uk", visits: 0 },
    ],
    nudge: "3 quick fixes could move you toward page 1 for “web design berkshire” — Review",
  },
  {
    id: "horizn-app-com",
    url: "horizn-app.com",
    status: "healthy",
    statusNote: "Climbing steadily — keep publishing",
    leadSentence: "You're getting more visible on Google.",
    seen: 28,
    seenDeltaPct: 12,
    visited: 7,
    visitedDeltaPct: 40,
    position: 8.2,
    prevPosition: 9.0,
    topQueries: [
      { query: "horizn app", visits: 5 },
      { query: "gamified driving app", visits: 2 },
    ],
    nudge: "1 content gap found: “apps like life360 for driving” — Review",
  },
  {
    id: "roameo-vans-co-uk",
    url: "roameo-vans.co.uk",
    status: "healthy",
    statusNote: "Holding steady on page 2",
    leadSentence: "Steady month — a small push could reach page 1.",
    seen: 1240,
    seenDeltaPct: -4,
    visited: 61,
    visitedDeltaPct: 8,
    position: 14.6,
    prevPosition: 14.2,
    topQueries: [
      { query: "camper van conversion berkshire", visits: 24 },
      { query: "vw transporter conversion cost", visits: 18 },
      { query: "campervan electrics installer", visits: 11 },
    ],
    nudge: "2 pages have weak titles holding them on page 2 — Review",
  },
];

export function getMockSite(id: string): MockSite | undefined {
  return MOCK_SITES.find((s) => s.id === id);
}
