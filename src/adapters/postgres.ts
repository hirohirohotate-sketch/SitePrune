import {
  type CrawlPage,
  type JsonObject,
  type PageDailyStats,
  type SitePruneEvent,
  type SitePruneModelAdapter
} from "../types.js";

export interface PostgresQueryable {
  query<T = Record<string, unknown>>(sql: string, values?: readonly unknown[]): Promise<{ rows: T[] }>;
}

export class PostgresSitePruneAdapter implements SitePruneModelAdapter {
  constructor(private readonly db: PostgresQueryable) {}

  async insertEvents(events: SitePruneEvent[]): Promise<void> {
    for (const event of events) {
      await this.db.query(
        `INSERT INTO site_prune_events
          (schema_version, session_id, path, event_type, value, metadata, occurred_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
        [
          event.schemaVersion,
          event.sessionId,
          event.path,
          event.eventType,
          event.value,
          JSON.stringify(event.metadata),
          event.occurredAt
        ]
      );
    }
  }

  async upsertCrawlPages(pages: CrawlPage[]): Promise<void> {
    for (const page of pages) {
      await this.db.query(
        `INSERT INTO site_prune_crawl_pages
          (path, schema_version, url, status_code, indexability, title, h1, word_count, inlinks, outlinks, canonical, last_modified, metadata, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, NOW())
         ON CONFLICT (path) DO UPDATE SET
          schema_version = EXCLUDED.schema_version,
          url = EXCLUDED.url,
          status_code = EXCLUDED.status_code,
          indexability = EXCLUDED.indexability,
          title = EXCLUDED.title,
          h1 = EXCLUDED.h1,
          word_count = EXCLUDED.word_count,
          inlinks = EXCLUDED.inlinks,
          outlinks = EXCLUDED.outlinks,
          canonical = EXCLUDED.canonical,
          last_modified = EXCLUDED.last_modified,
          metadata = EXCLUDED.metadata,
          updated_at = NOW()`,
        [
          page.path,
          page.schemaVersion,
          page.url,
          page.statusCode,
          page.indexability,
          page.title,
          page.h1,
          page.wordCount,
          page.inlinks,
          page.outlinks,
          page.canonical,
          page.lastModified,
          JSON.stringify(page.metadata)
        ]
      );
    }
  }

  async listPageDailyStats(range: { from: string; to: string }): Promise<PageDailyStats[]> {
    const result = await this.db.query<PageDailyStatsRow>(
      `SELECT
        path,
        date::text,
        page_views,
        active_seconds,
        internal_clicks,
        outbound_clicks,
        cta_clicks,
        avg_scroll,
        internal_entries,
        exits
       FROM site_prune_page_daily_stats
       WHERE date >= $1::date AND date <= $2::date
       ORDER BY date DESC, path ASC`,
      [range.from, range.to]
    );

    return result.rows.map(toPageDailyStats);
  }

  async listCrawlPages(): Promise<CrawlPage[]> {
    const result = await this.db.query<CrawlPageRow>(
      `SELECT
        path,
        schema_version,
        url,
        status_code,
        indexability,
        title,
        h1,
        word_count,
        inlinks,
        outlinks,
        canonical,
        last_modified,
        metadata
       FROM site_prune_crawl_pages
       ORDER BY path ASC`
    );

    return result.rows.map(toCrawlPage);
  }
}

interface PageDailyStatsRow {
  path: string;
  date: string;
  page_views: number;
  active_seconds: number;
  internal_clicks: number;
  outbound_clicks: number;
  cta_clicks: number;
  avg_scroll: string | number;
  internal_entries: number;
  exits: number;
}

interface CrawlPageRow {
  path: string;
  schema_version: CrawlPage["schemaVersion"];
  url: string | null;
  status_code: number | null;
  indexability: string | null;
  title: string | null;
  h1: string | null;
  word_count: number | null;
  inlinks: number | null;
  outlinks: number | null;
  canonical: string | null;
  last_modified: string | null;
  metadata: JsonObject;
}

function toPageDailyStats(row: PageDailyStatsRow): PageDailyStats {
  return {
    path: row.path,
    date: row.date.slice(0, 10),
    pageViews: Number(row.page_views),
    activeSeconds: Number(row.active_seconds),
    internalClicks: Number(row.internal_clicks),
    outboundClicks: Number(row.outbound_clicks),
    ctaClicks: Number(row.cta_clicks),
    avgScroll: Number(row.avg_scroll),
    internalEntries: Number(row.internal_entries),
    exits: Number(row.exits)
  };
}

function toCrawlPage(row: CrawlPageRow): CrawlPage {
  return {
    schemaVersion: row.schema_version,
    path: row.path,
    url: row.url,
    statusCode: row.status_code,
    indexability: row.indexability,
    title: row.title,
    h1: row.h1,
    wordCount: row.word_count,
    inlinks: row.inlinks,
    outlinks: row.outlinks,
    canonical: row.canonical,
    lastModified: row.last_modified,
    metadata: row.metadata ?? {}
  };
}
