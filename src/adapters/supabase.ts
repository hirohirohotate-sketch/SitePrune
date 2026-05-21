import {
  SITE_PRUNE_CRAWL_SCHEMA_VERSION,
  type CrawlPage,
  type JsonObject,
  type PageDailyStats,
  type SitePruneEvent,
  type SitePruneModelAdapter
} from "../types.js";

export interface SupabaseClientLike {
  from(table: string): SupabaseTableLike;
}

export interface SupabaseTableLike {
  insert(values: unknown): PromiseLike<SupabaseResult>;
  upsert(values: unknown, options?: { onConflict?: string }): PromiseLike<SupabaseResult>;
  select(columns?: string): SupabaseFilterLike;
}

export interface SupabaseFilterLike extends PromiseLike<SupabaseResult<unknown[]>> {
  gte(column: string, value: unknown): SupabaseFilterLike;
  lte(column: string, value: unknown): SupabaseFilterLike;
  order(column: string, options?: { ascending?: boolean }): SupabaseFilterLike;
}

export interface SupabaseResult<T = unknown> {
  data?: T | null;
  error?: { message?: string } | null;
}

export class SupabaseSitePruneAdapter implements SitePruneModelAdapter {
  constructor(private readonly client: SupabaseClientLike) {}

  async insertEvents(events: SitePruneEvent[]): Promise<void> {
    const result = await this.client.from("site_prune_events").insert(events.map(toEventRow));
    throwIfSupabaseError(result);
  }

  async upsertCrawlPages(pages: CrawlPage[]): Promise<void> {
    const result = await this.client
      .from("site_prune_crawl_pages")
      .upsert(pages.map(toCrawlPageRow), { onConflict: "path" });
    throwIfSupabaseError(result);
  }

  async listPageDailyStats(range: { from: string; to: string }): Promise<PageDailyStats[]> {
    const result = await this.client
      .from("site_prune_page_daily_stats")
      .select(
        "path,date,page_views,active_seconds,internal_clicks,outbound_clicks,cta_clicks,avg_scroll,internal_entries,exits"
      )
      .gte("date", range.from)
      .lte("date", range.to)
      .order("date", { ascending: false })
      .order("path", { ascending: true });

    throwIfSupabaseError(result);
    return ((result.data ?? []) as PageDailyStatsRow[]).map(toPageDailyStats);
  }

  async listCrawlPages(): Promise<CrawlPage[]> {
    const result = await this.client
      .from("site_prune_crawl_pages")
      .select(
        "path,schema_version,url,status_code,indexability,title,h1,word_count,inlinks,outlinks,canonical,last_modified,metadata"
      )
      .order("path", { ascending: true });

    throwIfSupabaseError(result);
    return ((result.data ?? []) as CrawlPageRow[]).map(toCrawlPage);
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
  avg_scroll: number;
  internal_entries: number;
  exits: number;
}

interface CrawlPageRow {
  path: string;
  schema_version?: CrawlPage["schemaVersion"];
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
  metadata: JsonObject | null;
}

function toEventRow(event: SitePruneEvent) {
  return {
    schema_version: event.schemaVersion,
    session_id: event.sessionId,
    path: event.path,
    event_type: event.eventType,
    value: event.value,
    metadata: event.metadata,
    occurred_at: event.occurredAt
  };
}

function toCrawlPageRow(page: CrawlPage) {
  return {
    path: page.path,
    schema_version: page.schemaVersion,
    url: page.url,
    status_code: page.statusCode,
    indexability: page.indexability,
    title: page.title,
    h1: page.h1,
    word_count: page.wordCount,
    inlinks: page.inlinks,
    outlinks: page.outlinks,
    canonical: page.canonical,
    last_modified: page.lastModified,
    metadata: page.metadata
  };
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
    schemaVersion: row.schema_version ?? SITE_PRUNE_CRAWL_SCHEMA_VERSION,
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

function throwIfSupabaseError(result: SupabaseResult): void {
  if (result.error) {
    throw new Error(result.error.message ?? "Supabase SitePrune adapter error");
  }
}
