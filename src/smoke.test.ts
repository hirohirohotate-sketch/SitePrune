import assert from "node:assert/strict";
import { test } from "node:test";
import { MemorySitePruneAdapter } from "./adapters/memory.js";
import { PostgresSitePruneAdapter, type PostgresQueryable } from "./adapters/postgres.js";
import { aggregateDailyStats } from "./aggregate.js";
import { analyzePages } from "./analysis.js";
import { isBotRequest, isBotUserAgent } from "./bot.js";
import { createDashboardSummary } from "./dashboard.js";
import { normalizeEvent } from "./events.js";
import { parseScreamingFrogCsv, parseScreamingFrogCsvWithReport } from "./importers/screaming-frog.js";
import { createSitePruneRouteHandler } from "./next.js";
import { EventQueue } from "./queue.js";

test("normalizes and aggregates events", () => {
  const events = [
    normalizeEvent({ path: "https://example.com/blog/a?x=1", eventType: "page_view", metadata: { referrerType: "internal" } }),
    normalizeEvent({ path: "/blog/a", eventType: "active_time", value: 12 }),
    normalizeEvent({ path: "/blog/a", eventType: "scroll_depth", value: 80 }),
    normalizeEvent({ path: "/blog/a", eventType: "cta_click" })
  ];

  const [row] = aggregateDailyStats(events);

  assert.equal(row?.path, "/blog/a");
  assert.equal(row?.pageViews, 1);
  assert.equal(row?.activeSeconds, 12);
  assert.equal(row?.avgScroll, 0.8);
  assert.equal(row?.internalEntries, 1);
});

test("imports Screaming Frog CSV and feeds recommendations", () => {
  const crawl = parseScreamingFrogCsv(
    [
      "Address,Status Code,Indexability,Title 1,H1-1,Word Count,Unique Inlinks,Canonical Link Element 1",
      "https://example.com/blog/old,200,Indexable,Old post,Old post,240,1,https://example.com/blog/new"
    ].join("\n")
  );

  const recommendations = analyzePages(
    [
      {
        path: "/blog/old",
        date: "2026-05-21",
        pageViews: 1,
        activeSeconds: 2,
        internalClicks: 0,
        outboundClicks: 0,
        ctaClicks: 0,
        avgScroll: 0.2,
        internalEntries: 0,
        exits: 1
      }
    ],
    crawl
  );

  assert.equal(crawl[0]?.path, "/blog/old");
  assert.equal(crawl[0]?.canonical, "/blog/new");
  assert.equal(recommendations[0]?.kind, "MERGE");
});

test("imports Screaming Frog CSV with a validation report", () => {
  const result = parseScreamingFrogCsvWithReport(
    [
      "Address,Status Code,Title 1",
      "https://example.com/blog/a,200,A",
      "https://example.com/blog/a,200,A duplicate",
      ",200,No address",
      "",
      "https://example.com/blog/b,404,B"
    ].join("\n")
  );

  assert.equal(result.pages.length, 2);
  assert.equal(result.report.totalRows, 5);
  assert.equal(result.report.importedRows, 2);
  assert.equal(result.report.skippedRows, 3);
  assert.deepEqual(result.report.duplicatePaths, ["/blog/a"]);
  assert.equal(result.report.warnings.some((warning) => warning.code === "duplicate_path"), true);
  assert.equal(result.report.warnings.some((warning) => warning.code === "missing_path"), true);
  assert.equal(result.report.warnings.some((warning) => warning.code === "empty_row"), true);
});

test("reports missing Screaming Frog URL columns without breaking the legacy parser", () => {
  const result = parseScreamingFrogCsvWithReport("Status Code,Title 1\n200,A");
  const legacy = parseScreamingFrogCsv("Status Code,Title 1\n200,A");

  assert.deepEqual(result.pages, []);
  assert.deepEqual(legacy, []);
  assert.deepEqual(result.report.missingColumns, ["Address or URL"]);
  assert.equal(result.report.warnings.some((warning) => warning.code === "missing_required_columns"), true);
});

test("adapter boundary stores events and crawler pages independently", async () => {
  const adapter = new MemorySitePruneAdapter();
  await adapter.insertEvents([
    normalizeEvent({ path: "/blog/a", eventType: "page_view", occurredAt: "2026-05-21T00:00:00.000Z" })
  ]);
  await adapter.upsertCrawlPages(parseScreamingFrogCsv("Address,Status Code\nhttps://example.com/blog/a,200"));

  const stats = await adapter.listPageDailyStats({ from: "2026-05-21", to: "2026-05-21" });
  const crawl = await adapter.listCrawlPages();

  assert.equal(stats[0]?.pageViews, 1);
  assert.equal(crawl[0]?.statusCode, 200);
});

test("dashboard summary groups recommendation decisions", () => {
  const recommendations = analyzePages([
    {
      path: "/blog/a",
      date: "2026-05-21",
      pageViews: 10,
      activeSeconds: 100,
      internalClicks: 4,
      outboundClicks: 1,
      ctaClicks: 2,
      avgScroll: 0.8,
      internalEntries: 3,
      exits: 2
    }
  ]);

  const summary = createDashboardSummary(recommendations);

  assert.equal(summary.totalPages, 1);
  assert.equal(Object.values(summary.byKind).reduce((total, count) => total + count, 0), 1);
});

test("postgres adapter writes through a query boundary", async () => {
  const calls: Array<{ sql: string; values?: readonly unknown[] }> = [];
  const db: PostgresQueryable = {
    async query(sql, values) {
      calls.push({ sql, values });
      return { rows: [] };
    }
  };
  const adapter = new PostgresSitePruneAdapter(db);

  await adapter.insertEvents([normalizeEvent({ path: "/blog/a", eventType: "page_view" })]);

  assert.match(calls[0]?.sql ?? "", /INSERT INTO site_prune_events/);
  assert.equal(calls[0]?.values?.[2], "/blog/a");
});

test("bot helpers detect crawler user agents without blocking normal browsers", () => {
  assert.equal(isBotUserAgent("Mozilla/5.0 AppleWebKit/537.36 Chrome/124.0 Safari/537.36"), false);
  assert.equal(isBotUserAgent("Mozilla/5.0 compatible; Googlebot/2.1; +http://www.google.com/bot.html"), true);
  assert.equal(isBotUserAgent("facebookexternalhit/1.1"), true);
  assert.equal(isBotUserAgent(""), false);

  const request = new Request("https://example.com/api/site-prune", {
    headers: {
      "user-agent": "AhrefsBot/7.0"
    }
  });
  assert.equal(isBotRequest(request), true);
});

test("route handler returns stable validation errors", async () => {
  const adapter = new MemorySitePruneAdapter();
  const handler = createSitePruneRouteHandler({ adapter, maxEventsPerRequest: 1 });

  const invalidJson = await handler(
    new Request("https://example.com/api/site-prune", {
      method: "POST",
      body: "{"
    })
  );
  assert.equal(invalidJson.status, 400);
  assert.equal((await invalidJson.json()).error.code, "invalid_json");

  const invalidPayload = await handler(jsonRequest({ eventType: "page_view" }));
  assert.equal(invalidPayload.status, 400);
  assert.equal((await invalidPayload.json()).error.code, "invalid_payload");

  const tooMany = await handler(jsonRequest([{ eventType: "page_view" }, { eventType: "page_view" }]));
  assert.equal(tooMany.status, 413);
  assert.equal((await tooMany.json()).error.code, "too_many_events");

  const invalidEvent = await handler(jsonRequest([{ eventType: "not_real" }]));
  const invalidEventBody = await invalidEvent.json();
  assert.equal(invalidEvent.status, 400);
  assert.equal(invalidEventBody.error.code, "invalid_event");
  assert.equal(invalidEventBody.error.field, undefined);
});

test("route handler supports rate limit hooks", async () => {
  const adapter = new MemorySitePruneAdapter();
  const handler = createSitePruneRouteHandler({
    adapter,
    rateLimit() {
      return {
        ok: false,
        retryAfter: 30,
        message: "Slow down."
      };
    }
  });

  const response = await handler(jsonRequest([{ eventType: "page_view", path: "/blog/a" }]));
  const body = await response.json();

  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "30");
  assert.equal(body.error.code, "rate_limited");
  assert.equal(body.error.message, "Slow down.");
});

test("route handler continues when the optional rate limit hook fails", async () => {
  const adapter = new MemorySitePruneAdapter();
  const handler = createSitePruneRouteHandler({
    adapter,
    rateLimit() {
      throw new Error("limiter unavailable");
    }
  });

  const response = await handler(jsonRequest([{ eventType: "page_view", path: "/blog/a" }]));
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.accepted, 1);
});

test("route handler returns a stable storage error", async () => {
  const handler = createSitePruneRouteHandler({
    adapter: {
      async insertEvents() {
        throw new Error("database is down");
      }
    }
  });

  const response = await handler(jsonRequest([{ eventType: "page_view", path: "/blog/a" }]));
  const body = await response.json();

  assert.equal(response.status, 500);
  assert.equal(body.error.code, "storage_error");
  assert.equal(body.error.message, "Failed to store SitePrune events.");
});

test("event queue drops old events when full by default policy", () => {
  const queue = new EventQueue<string>({
    maxSize: 2,
    maxRetries: 3,
    dropPolicy: "drop_oldest"
  });

  assert.deepEqual(queue.enqueue("a"), []);
  assert.deepEqual(queue.enqueue("b"), []);
  const drops = queue.enqueue("c");
  const batch = queue.take(10).map((item) => item.value);

  assert.equal(drops[0]?.reason, "queue_full");
  assert.equal(drops[0]?.item.value, "a");
  assert.deepEqual(batch, ["b", "c"]);
});

test("event queue can drop newest events when configured", () => {
  const queue = new EventQueue<string>({
    maxSize: 2,
    maxRetries: 3,
    dropPolicy: "drop_newest"
  });

  queue.enqueue("a");
  queue.enqueue("b");
  const drops = queue.enqueue("c");
  const batch = queue.take(10).map((item) => item.value);

  assert.equal(drops[0]?.reason, "queue_full");
  assert.equal(drops[0]?.item.value, "c");
  assert.deepEqual(batch, ["a", "b"]);
});

test("event queue drops failed events after max retries", () => {
  const queue = new EventQueue<string>({
    maxSize: 2,
    maxRetries: 1,
    dropPolicy: "drop_oldest"
  });

  queue.enqueue("a");
  const firstBatch = queue.take(1);
  assert.deepEqual(queue.requeueFailed(firstBatch), []);
  const secondBatch = queue.take(1);
  const drops = queue.requeueFailed(secondBatch);

  assert.equal(drops[0]?.reason, "max_retries");
  assert.equal(drops[0]?.item.value, "a");
  assert.equal(queue.length, 0);
});

function jsonRequest(body: unknown): Request {
  return new Request("https://example.com/api/site-prune", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
}
