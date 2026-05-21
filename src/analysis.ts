import {
  SITE_PRUNE_ANALYSIS_SCHEMA_VERSION,
  type AnalysisThresholds,
  type AnalyzeOptions,
  type CrawlPage,
  type PageDailyStats,
  type PageMetrics,
  type PageRecommendation,
  type ScoreWeights
} from "./types.js";

const defaultWeights: ScoreWeights = {
  pv: 0.35,
  active: 0.3,
  cta: 0.25,
  scroll: 0.1
};

const defaultThresholds: AnalysisThresholds = {
  lowPvRatio: 0.003,
  highPvRatio: 0.05,
  lowScore: 20,
  keepScore: 70,
  lowScroll: 0.45,
  lowInternalEntryRatio: 0.02,
  thinWordCount: 500
};

export function analyzePages(
  stats: PageDailyStats[],
  crawlPages: CrawlPage[] = [],
  options: AnalyzeOptions = {}
): PageRecommendation[] {
  const weights = { ...defaultWeights, ...options.weights };
  const thresholds = { ...defaultThresholds, ...options.thresholds };
  const crawlByPath = new Map(crawlPages.map((page) => [page.path, page]));
  const totals = getTotals(stats);

  return stats
    .map((row) => {
      const metrics = getMetrics(row, totals, weights);
      const crawl = crawlByPath.get(row.path) ?? null;
      return recommend(row, metrics, crawl, thresholds);
    })
    .sort((a, b) => a.score - b.score || a.path.localeCompare(b.path));
}

function getTotals(stats: PageDailyStats[]) {
  return stats.reduce(
    (totals, row) => {
      totals.pageViews += row.pageViews;
      totals.activeSeconds += row.activeSeconds;
      totals.clicks += row.internalClicks + row.outboundClicks;
      totals.ctaClicks += row.ctaClicks;
      totals.internalEntries += row.internalEntries;
      totals.exits += row.exits;
      return totals;
    },
    {
      pageViews: 0,
      activeSeconds: 0,
      clicks: 0,
      ctaClicks: 0,
      internalEntries: 0,
      exits: 0
    }
  );
}

function getMetrics(row: PageDailyStats, totals: ReturnType<typeof getTotals>, weights: ScoreWeights): PageMetrics {
  const pvRatio = ratio(row.pageViews, totals.pageViews);
  const activeRatio = ratio(row.activeSeconds, totals.activeSeconds);
  const clickRatio = ratio(row.internalClicks + row.outboundClicks, totals.clicks);
  const ctaRatio = ratio(row.ctaClicks, totals.ctaClicks);
  const avgScroll = clamp01(row.avgScroll > 1 ? row.avgScroll / 100 : row.avgScroll);
  const internalEntryRatio = ratio(row.internalEntries, totals.internalEntries);
  const exitRatio = ratio(row.exits, Math.max(row.pageViews, 1));
  const score =
    100 *
    (weights.pv * pvRatio + weights.active * activeRatio + weights.cta * ctaRatio + weights.scroll * avgScroll);

  return {
    path: row.path,
    pvRatio,
    activeRatio,
    clickRatio,
    ctaRatio,
    avgScroll,
    internalEntryRatio,
    exitRatio,
    score: Math.round(score * 100) / 100
  };
}

function recommend(
  row: PageDailyStats,
  metrics: PageMetrics,
  crawl: CrawlPage | null,
  thresholds: AnalysisThresholds
): PageRecommendation {
  const reasons: string[] = [];
  let kind: PageRecommendation["kind"] = "IMPROVE";

  if (metrics.score >= thresholds.keepScore || (metrics.pvRatio >= thresholds.highPvRatio && row.ctaClicks > 0)) {
    kind = "KEEP";
    reasons.push("High score or high page-view share with CTA activity.");
  } else if (
    metrics.pvRatio < thresholds.lowPvRatio &&
    row.ctaClicks === 0 &&
    metrics.score < thresholds.lowScore &&
    metrics.internalEntryRatio < thresholds.lowInternalEntryRatio
  ) {
    kind = "DELETE";
    reasons.push("Low page-view share, no CTA activity, low score, and low internal entry share.");
  } else if (crawl?.indexability?.toLowerCase().includes("non-indexable")) {
    kind = "NOINDEX";
    reasons.push("Crawler reports the page as non-indexable.");
  } else if ((crawl?.canonical && crawl.canonical !== crawl.path) || isThinDuplicateCandidate(crawl, thresholds)) {
    kind = "MERGE";
    reasons.push("Crawler signals suggest this page may overlap with another canonical or thin page.");
  } else if ((crawl?.inlinks ?? Number.POSITIVE_INFINITY) <= 1 || metrics.internalEntryRatio < thresholds.lowInternalEntryRatio) {
    kind = "LINK_MORE";
    reasons.push("Internal link signals are weak.");
  } else if (metrics.pvRatio >= thresholds.highPvRatio && metrics.avgScroll < thresholds.lowScroll) {
    kind = "IMPROVE";
    reasons.push("High page-view share but low average scroll depth.");
  } else {
    reasons.push("Mixed signals; review title, intro, internal links, and CTA placement.");
  }

  return {
    schemaVersion: SITE_PRUNE_ANALYSIS_SCHEMA_VERSION,
    path: row.path,
    kind,
    score: metrics.score,
    reasons,
    metrics,
    crawl
  };
}

function isThinDuplicateCandidate(crawl: CrawlPage | null, thresholds: AnalysisThresholds): boolean {
  if (!crawl) return false;
  return crawl.wordCount !== null && crawl.wordCount > 0 && crawl.wordCount < thresholds.thinWordCount;
}

function ratio(value: number, total: number): number {
  if (total <= 0) return 0;
  return clamp01(value / total);
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}
