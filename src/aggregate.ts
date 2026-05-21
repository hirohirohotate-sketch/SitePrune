import { type PageDailyStats, type SitePruneEvent } from "./types.js";

export function aggregateDailyStats(events: SitePruneEvent[]): PageDailyStats[] {
  const byKey = new Map<string, PageDailyStats & { scrollSamples: number }>();

  for (const event of events) {
    const date = event.occurredAt.slice(0, 10);
    const key = `${event.path}\n${date}`;
    const row =
      byKey.get(key) ??
      {
        path: event.path,
        date,
        pageViews: 0,
        activeSeconds: 0,
        internalClicks: 0,
        outboundClicks: 0,
        ctaClicks: 0,
        avgScroll: 0,
        internalEntries: 0,
        exits: 0,
        scrollSamples: 0
      };

    if (event.eventType === "page_view") {
      row.pageViews += 1;
      if (event.metadata.referrerType === "internal") row.internalEntries += 1;
    }
    if (event.eventType === "active_time") row.activeSeconds += Math.max(0, event.value ?? 0);
    if (event.eventType === "internal_click") row.internalClicks += 1;
    if (event.eventType === "outbound_click") row.outboundClicks += 1;
    if (event.eventType === "cta_click") row.ctaClicks += 1;
    if (event.eventType === "scroll_depth") {
      const value = clampScroll(event.value ?? 0);
      row.avgScroll = (row.avgScroll * row.scrollSamples + value) / (row.scrollSamples + 1);
      row.scrollSamples += 1;
    }
    if (event.metadata.isExit === true) row.exits += 1;

    byKey.set(key, row);
  }

  return [...byKey.values()].map(({ scrollSamples, ...row }) => ({
    ...row,
    avgScroll: Math.round(row.avgScroll * 10000) / 10000
  }));
}

function clampScroll(value: number): number {
  const normalized = value > 1 ? value / 100 : value;
  if (!Number.isFinite(normalized)) return 0;
  return Math.max(0, Math.min(1, normalized));
}
