CREATE TABLE IF NOT EXISTS site_prune_events (
  id BIGSERIAL PRIMARY KEY,
  schema_version TEXT NOT NULL DEFAULT 'siteprune.event.v1',
  session_id TEXT,
  path TEXT NOT NULL,
  event_type TEXT NOT NULL,
  value NUMERIC,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS site_prune_events_path_time_idx
  ON site_prune_events (path, occurred_at);

CREATE INDEX IF NOT EXISTS site_prune_events_type_time_idx
  ON site_prune_events (event_type, occurred_at);

CREATE TABLE IF NOT EXISTS site_prune_crawl_pages (
  path TEXT PRIMARY KEY,
  schema_version TEXT NOT NULL DEFAULT 'siteprune.crawl.v1',
  url TEXT,
  status_code INTEGER,
  indexability TEXT,
  title TEXT,
  h1 TEXT,
  word_count INTEGER,
  inlinks INTEGER,
  outlinks INTEGER,
  canonical TEXT,
  last_modified TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS site_prune_page_daily_stats (
  path TEXT NOT NULL,
  date DATE NOT NULL,
  page_views INTEGER NOT NULL DEFAULT 0,
  active_seconds INTEGER NOT NULL DEFAULT 0,
  internal_clicks INTEGER NOT NULL DEFAULT 0,
  outbound_clicks INTEGER NOT NULL DEFAULT 0,
  cta_clicks INTEGER NOT NULL DEFAULT 0,
  avg_scroll NUMERIC NOT NULL DEFAULT 0,
  internal_entries INTEGER NOT NULL DEFAULT 0,
  exits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (path, date)
);

CREATE TABLE IF NOT EXISTS site_prune_page_recommendations (
  path TEXT PRIMARY KEY,
  schema_version TEXT NOT NULL DEFAULT 'siteprune.analysis.v1',
  kind TEXT NOT NULL,
  score NUMERIC NOT NULL,
  reasons JSONB NOT NULL DEFAULT '[]'::jsonb,
  metrics JSONB NOT NULL,
  crawl JSONB,
  analyzed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION site_prune_rollup_daily(from_date DATE, to_date DATE)
RETURNS VOID AS $$
BEGIN
  INSERT INTO site_prune_page_daily_stats (
    path,
    date,
    page_views,
    active_seconds,
    internal_clicks,
    outbound_clicks,
    cta_clicks,
    avg_scroll,
    internal_entries,
    exits
  )
  SELECT
    path,
    occurred_at::date AS date,
    COUNT(*) FILTER (WHERE event_type = 'page_view')::integer AS page_views,
    COALESCE(SUM(value) FILTER (WHERE event_type = 'active_time'), 0)::integer AS active_seconds,
    COUNT(*) FILTER (WHERE event_type = 'internal_click')::integer AS internal_clicks,
    COUNT(*) FILTER (WHERE event_type = 'outbound_click')::integer AS outbound_clicks,
    COUNT(*) FILTER (WHERE event_type = 'cta_click')::integer AS cta_clicks,
    COALESCE(
      AVG(
        CASE
          WHEN event_type = 'scroll_depth' AND value > 1 THEN value / 100
          WHEN event_type = 'scroll_depth' THEN value
          ELSE NULL
        END
      ),
      0
    ) AS avg_scroll,
    COUNT(*) FILTER (
      WHERE event_type = 'page_view'
      AND metadata->>'referrerType' = 'internal'
    )::integer AS internal_entries,
    COUNT(*) FILTER (WHERE metadata->>'isExit' = 'true')::integer AS exits
  FROM site_prune_events
  WHERE occurred_at::date >= from_date
    AND occurred_at::date <= to_date
  GROUP BY path, occurred_at::date
  ON CONFLICT (path, date) DO UPDATE SET
    page_views = EXCLUDED.page_views,
    active_seconds = EXCLUDED.active_seconds,
    internal_clicks = EXCLUDED.internal_clicks,
    outbound_clicks = EXCLUDED.outbound_clicks,
    cta_clicks = EXCLUDED.cta_clicks,
    avg_scroll = EXCLUDED.avg_scroll,
    internal_entries = EXCLUDED.internal_entries,
    exits = EXCLUDED.exits;
END;
$$ LANGUAGE plpgsql;
