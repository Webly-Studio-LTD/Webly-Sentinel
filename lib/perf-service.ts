import { latestPerformance, savePerformance } from "./console-db";
import { runPageSpeed } from "./pagespeed";

/** Run PageSpeed for a site and store the snapshot. */
export async function refreshPerformance(siteId: string, siteUrl: string, strategy: "mobile" | "desktop") {
  const result = await runPageSpeed(`https://${siteUrl.replace(/^https?:\/\//, "")}`, strategy);
  await savePerformance(siteId, {
    strategy: result.strategy,
    performance: result.performance,
    accessibility: result.accessibility,
    bestPractices: result.bestPractices,
    seo: result.seo,
    metrics: result.metrics,
    field: result.field,
    opportunities: result.opportunities,
  });
  return latestPerformance(siteId, strategy);
}
