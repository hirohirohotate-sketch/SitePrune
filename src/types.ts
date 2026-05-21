export const SITE_PRUNE_EVENT_SCHEMA_VERSION = "siteprune.event.v1" as const;
export const SITE_PRUNE_CRAWL_SCHEMA_VERSION = "siteprune.crawl.v1" as const;
export const SITE_PRUNE_ANALYSIS_SCHEMA_VERSION = "siteprune.analysis.v1" as const;

export const eventTypes = [
  "page_view",
  "active_time",
  "scroll_depth",
  "internal_click",
  "outbound_click",
  "cta_click",
  "custom_event"
] as const;

export type SitePruneEventType = (typeof eventTypes)[number];

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export interface TrackerOptions {
  endpoint?: string;
  batchSize?: number;
  flushIntervalMs?: number;
  activeTimeIntervalMs?: number;
  maxQueueSize?: number;
  maxRetries?: number;
  dropPolicy?: "drop_oldest" | "drop_newest";
  path?: () => string;
  autoPageView?: boolean;
  autoScrollDepth?: boolean;
  autoActiveTime?: boolean;
  autoClicks?: boolean;
  autoRouteChanges?: boolean;
}

export interface TrackEventInput {
  path?: string;
  eventType: SitePruneEventType;
  value?: number;
  metadata?: JsonObject;
  sessionId?: string | null;
  occurredAt?: Date | string;
}

export interface SitePruneEvent {
  schemaVersion: typeof SITE_PRUNE_EVENT_SCHEMA_VERSION;
  path: string;
  eventType: SitePruneEventType;
  value: number | null;
  metadata: JsonObject;
  sessionId: string | null;
  occurredAt: string;
}

export interface PageDailyStats {
  path: string;
  date: string;
  pageViews: number;
  activeSeconds: number;
  internalClicks: number;
  outboundClicks: number;
  ctaClicks: number;
  avgScroll: number;
  internalEntries: number;
  exits: number;
}

export interface ScreamingFrogRow {
  [column: string]: string | number | null | undefined;
}

export type ImportWarningCode = "empty_row" | "missing_path" | "duplicate_path" | "missing_required_columns";

export interface ImportWarning {
  code: ImportWarningCode;
  message: string;
  rowNumber?: number;
  path?: string;
}

export interface ScreamingFrogImportReport {
  totalRows: number;
  importedRows: number;
  skippedRows: number;
  missingColumns: string[];
  duplicatePaths: string[];
  warnings: ImportWarning[];
}

export interface ScreamingFrogImportResult {
  pages: CrawlPage[];
  report: ScreamingFrogImportReport;
}

export interface CrawlPageInput {
  url?: string | null;
  path?: string | null;
  statusCode?: number | null;
  indexability?: string | null;
  title?: string | null;
  h1?: string | null;
  wordCount?: number | null;
  inlinks?: number | null;
  outlinks?: number | null;
  canonical?: string | null;
  lastModified?: string | null;
  metadata?: JsonObject;
}

export interface CrawlPage {
  schemaVersion: typeof SITE_PRUNE_CRAWL_SCHEMA_VERSION;
  path: string;
  url: string | null;
  statusCode: number | null;
  indexability: string | null;
  title: string | null;
  h1: string | null;
  wordCount: number | null;
  inlinks: number | null;
  outlinks: number | null;
  canonical: string | null;
  lastModified: string | null;
  metadata: JsonObject;
}

export interface PageMetrics {
  path: string;
  pvRatio: number;
  activeRatio: number;
  clickRatio: number;
  ctaRatio: number;
  avgScroll: number;
  internalEntryRatio: number;
  exitRatio: number;
  score: number;
}

export type RecommendationKind =
  | "KEEP"
  | "IMPROVE"
  | "MERGE"
  | "NOINDEX"
  | "DELETE"
  | "LINK_MORE";

export interface PageRecommendation {
  schemaVersion: typeof SITE_PRUNE_ANALYSIS_SCHEMA_VERSION;
  path: string;
  kind: RecommendationKind;
  score: number;
  reasons: string[];
  metrics: PageMetrics;
  crawl: CrawlPage | null;
}

export interface ScoreWeights {
  pv: number;
  active: number;
  cta: number;
  scroll: number;
}

export interface AnalysisThresholds {
  lowPvRatio: number;
  highPvRatio: number;
  lowScore: number;
  keepScore: number;
  lowScroll: number;
  lowInternalEntryRatio: number;
  thinWordCount: number;
}

export interface AnalyzeOptions {
  weights?: Partial<ScoreWeights>;
  thresholds?: Partial<AnalysisThresholds>;
}

export interface SitePruneModelAdapter {
  insertEvents(events: SitePruneEvent[]): Promise<void>;
  upsertCrawlPages(pages: CrawlPage[]): Promise<void>;
  listPageDailyStats(range: { from: string; to: string }): Promise<PageDailyStats[]>;
  listCrawlPages?(): Promise<CrawlPage[]>;
}
