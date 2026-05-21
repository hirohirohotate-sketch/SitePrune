import { aggregateDailyStats } from "../aggregate.js";
import { type CrawlPage, type PageDailyStats, type SitePruneEvent, type SitePruneModelAdapter } from "../types.js";

export class MemorySitePruneAdapter implements SitePruneModelAdapter {
  private readonly events: SitePruneEvent[] = [];
  private readonly crawlPages = new Map<string, CrawlPage>();

  async insertEvents(events: SitePruneEvent[]): Promise<void> {
    this.events.push(...events);
  }

  async upsertCrawlPages(pages: CrawlPage[]): Promise<void> {
    for (const page of pages) {
      this.crawlPages.set(page.path, page);
    }
  }

  async listPageDailyStats(range: { from: string; to: string }): Promise<PageDailyStats[]> {
    return aggregateDailyStats(
      this.events.filter((event) => {
        const date = event.occurredAt.slice(0, 10);
        return date >= range.from && date <= range.to;
      })
    );
  }

  async listCrawlPages(): Promise<CrawlPage[]> {
    return [...this.crawlPages.values()];
  }
}
