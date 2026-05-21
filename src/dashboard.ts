import { type PageRecommendation, type RecommendationKind } from "./types.js";

export interface DashboardSummary {
  totalPages: number;
  averageScore: number;
  byKind: Record<RecommendationKind, number>;
  topPages: PageRecommendation[];
  bottomPages: PageRecommendation[];
}

const recommendationKinds: RecommendationKind[] = ["KEEP", "IMPROVE", "MERGE", "NOINDEX", "DELETE", "LINK_MORE"];

export function createDashboardSummary(recommendations: PageRecommendation[], limit = 5): DashboardSummary {
  const sortedByScore = [...recommendations].sort((a, b) => b.score - a.score);
  const byKind = Object.fromEntries(recommendationKinds.map((kind) => [kind, 0])) as Record<RecommendationKind, number>;

  for (const recommendation of recommendations) {
    byKind[recommendation.kind] += 1;
  }

  return {
    totalPages: recommendations.length,
    averageScore: round(
      recommendations.reduce((total, recommendation) => total + recommendation.score, 0) /
        Math.max(recommendations.length, 1)
    ),
    byKind,
    topPages: sortedByScore.slice(0, limit),
    bottomPages: sortedByScore.slice(-limit).reverse()
  };
}

function round(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}
