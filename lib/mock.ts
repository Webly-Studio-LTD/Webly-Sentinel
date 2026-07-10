import type { Teardown } from "./types";

// Phase 1 only — hardcoded report so the UI can be designed before the API is wired.
export const MOCK_TEARDOWN: Teardown = {
  domain: "horizn-app.com",
  brandSummary:
    "Horizn is a gamified driving companion that scores every journey, rewards consistent and engaged driving, and turns daily commutes into a social leaderboard with friends and local drivers.",
  positioning: "The social scoreboard for everyday driving.",
  audience:
    "Car enthusiasts and daily commuters aged 18–35 who want their time behind the wheel to count for something.",
  competitors: [
    {
      name: "Life360",
      domain: "life360.com",
      reason:
        "Owns 'driving score' and family-driving-report intent; ranks for nearly every driving-behavior query Horizn would want.",
      threat: "high",
    },
    {
      name: "Waze",
      domain: "waze.com",
      reason:
        "Captures the social-driving intent layer — community, points, and map presence — even though it's navigation-first.",
      threat: "medium",
    },
    {
      name: "RaceChrono",
      domain: "racechrono.com",
      reason:
        "Competes for enthusiast telemetry and lap/drive-logging intent among the same car-community audience.",
      threat: "medium",
    },
    {
      name: "Strava",
      domain: "strava.com",
      reason:
        "Not automotive, but defines the 'gamified activity + leaderboard' search pattern users compare Horizn against.",
      threat: "low",
    },
  ],
  keywordGaps: [
    {
      keyword: "gamified driving app",
      whyItMatters: "Exact-match category term with clear product intent and weak incumbent content.",
      estMonthlyVolume: 1300,
    },
    {
      keyword: "driving score app",
      whyItMatters: "High commercial intent; currently dominated by insurance telematics content.",
      estMonthlyVolume: 880,
    },
    {
      keyword: "apps like life360 for driving",
      whyItMatters: "Comparison intent from users already primed for a driving-score product.",
      estMonthlyVolume: 590,
    },
    {
      keyword: "safe driving rewards app",
      whyItMatters: "Adjacent intent Horizn can convert with a rewards-focused landing page.",
      estMonthlyVolume: 720,
    },
    {
      keyword: "car meet app",
      whyItMatters: "Community feature keyword with strong volume and low content competition.",
      estMonthlyVolume: 1900,
    },
    {
      keyword: "driving leaderboard",
      whyItMatters: "Low volume but near-zero competition; maps 1:1 to the core feature.",
      estMonthlyVolume: 260,
    },
  ],
  contentIdeas: [
    {
      title: "Best Gamified Driving App For Commuters",
      targetKeyword: "gamified driving app",
      intent: "commercial",
      estMonthlyTraffic: 950,
      difficulty: "medium",
    },
    {
      title: "How Driving Score Apps Actually Calculate Your Score",
      targetKeyword: "driving score app",
      intent: "informational",
      estMonthlyTraffic: 640,
      difficulty: "medium",
    },
    {
      title: "7 Apps Like Life360 That Focus On The Driving, Not The Tracking",
      targetKeyword: "apps like life360 for driving",
      intent: "commercial",
      estMonthlyTraffic: 480,
      difficulty: "low",
    },
    {
      title: "How To Find Car Meets Near You (And The Apps That Help)",
      targetKeyword: "car meet app",
      intent: "informational",
      estMonthlyTraffic: 1400,
      difficulty: "low",
    },
    {
      title: "Do Safe Driving Rewards Apps Really Pay Off?",
      targetKeyword: "safe driving rewards app",
      intent: "informational",
      estMonthlyTraffic: 520,
      difficulty: "medium",
    },
    {
      title: "Building A Driving Leaderboard With Your Friends: A Complete Guide",
      targetKeyword: "driving leaderboard",
      intent: "informational",
      estMonthlyTraffic: 210,
      difficulty: "low",
    },
  ],
  quickWins: [
    "Homepage title tag is under 30 characters — expand it to include the primary category keyword.",
    "Meta description is missing on the homepage; SERP snippet is being auto-generated.",
    "Only one H2 on the landing page — feature sections should each carry a keyword-bearing heading.",
    "og:image is not set, so social shares render without a preview card.",
  ],
  opportunityScore: 72,
  estMonthlyTrafficUplift: 4200,
};
