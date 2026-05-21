# SitePrune

SitePrune is a lightweight content pruning analytics library for SEO operators.

It is not a GA4 or Umami clone. SitePrune focuses on one workflow:

> Decide which pages should be kept, improved, merged, noindexed, linked more, or deleted.

## 5-Minute Next.js Setup

Install the library:

```sh
npm install site-prune
```

Create an event endpoint:

```ts
// app/api/site-prune/route.ts
import { createSitePruneRouteHandler, isBotRequest } from "site-prune/next";
import { SupabaseSitePruneAdapter } from "site-prune/adapters/supabase";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export const POST = createSitePruneRouteHandler({
  adapter: new SupabaseSitePruneAdapter(supabase),
  isBot: isBotRequest,
  rateLimit: async (request) => {
    return { ok: true };
  }
});
```

Start the tracker in a client component:

```tsx
"use client";

import { createTracker } from "site-prune";
import { useEffect } from "react";

export function SitePruneTracker() {
  useEffect(() => {
    const tracker = createTracker({ endpoint: "/api/site-prune" });
    return () => tracker.destroy();
  }, []);

  return null;
}
```

Run the SQL schema. For Supabase, use `schema/supabase.sql` in the SQL Editor. For plain PostgreSQL, use `schema/postgres.sql`.

```sh
psql "$DATABASE_URL" -f schema/postgres.sql
```

Roll up daily stats before viewing recommendations:

```sql
SELECT site_prune_rollup_daily(CURRENT_DATE - 30, CURRENT_DATE);
```

Analyze pages:

```ts
import { analyzePages } from "site-prune";

const stats = await adapter.listPageDailyStats({ from: "2026-05-01", to: "2026-05-21" });
const crawl = await adapter.listCrawlPages?.();
const recommendations = analyzePages(stats, crawl ?? []);
```

## What It Tracks

`createTracker` records these events by default:

- `page_view`
- SPA route-change `page_view` for History API navigation, including Next.js App Router transitions
- `active_time`
- `scroll_depth`
- `internal_click`
- `outbound_click`
- `cta_click` for elements with `data-site-prune-cta`

Manual events are available too:

```ts
tracker.trackCTA("signup_button");
tracker.trackEvent("purchase", { amount: 1200 });
```

You can disable automatic SPA route tracking if your app wants to call `trackPageView` manually:

```ts
createTracker({
  endpoint: "/api/site-prune",
  autoRouteChanges: false
});
```

Queue behavior is bounded by default:

```ts
createTracker({
  endpoint: "/api/site-prune",
  maxQueueSize: 100,
  maxRetries: 3,
  dropPolicy: "drop_oldest"
});
```

If the browser cannot send events, SitePrune retries each event up to `maxRetries`. When the queue is full, `drop_oldest` keeps recent behavior fresher; use `drop_newest` if you prefer preserving older events.

The browser session id uses `sessionStorage`. SitePrune does not require cookies, IP storage, or fingerprinting.

## Bot Filtering

Use the built-in bot helper in your route handler:

```ts
import { createSitePruneRouteHandler, isBotRequest } from "site-prune/next";

export const POST = createSitePruneRouteHandler({
  adapter,
  isBot: isBotRequest
});
```

This skips common crawlers and preview tools before events are inserted.

## Route Error Format

Route handler errors use a stable shape:

```json
{
  "ok": false,
  "error": {
    "code": "invalid_payload",
    "message": "Request body must be an event array or an object with an events array.",
    "field": "events"
  }
}
```

Current error codes:

- `invalid_json`
- `invalid_payload`
- `rate_limited`
- `too_many_events`
- `invalid_event`
- `storage_error`

## Rate Limiting

SitePrune keeps the rate limiter implementation outside the core library. Add your own Redis, Upstash, Cloudflare, or database-backed limiter through the route hook:

```ts
export const POST = createSitePruneRouteHandler({
  adapter,
  rateLimit: async (request) => {
    const allowed = await limiter.check(request);

    return allowed
      ? { ok: true }
      : {
          ok: false,
          retryAfter: 60,
          message: "Too many SitePrune requests."
        };
  }
});
```

When blocked, the route returns `429`, a `rate_limited` error code, and `Retry-After` when provided.

## Screaming Frog Import

SitePrune treats crawler data as a first-class pruning signal.

```ts
import { parseScreamingFrogCsv } from "site-prune";

const crawlPages = parseScreamingFrogCsv(csv);
await adapter.upsertCrawlPages(crawlPages);
```

Use the report variant when you want import diagnostics:

```ts
import { parseScreamingFrogCsvWithReport } from "site-prune";

const { pages, report } = parseScreamingFrogCsvWithReport(csv);

console.log(report.importedRows, report.skippedRows, report.missingColumns, report.duplicatePaths);
await adapter.upsertCrawlPages(pages);
```

Supported columns include:

- `Address`
- `Status Code`
- `Indexability`
- `Title 1`
- `H1-1`
- `Word Count`
- `Unique Inlinks`
- `Unique Outlinks`
- `Canonical Link Element 1`
- `Last Modified`

The report includes total rows, imported rows, skipped rows, missing required columns, duplicate paths, and row-level warnings.

## Example App

A runnable Next.js example lives in `examples/next-app`.

```sh
cd examples/next-app
npm install
npm run dev
```

The example includes:

- event collection route
- automatic browser tracker
- sample article pages with internal links, outbound links, CTAs, and custom events
- Screaming Frog CSV upload UI
- pruning dashboard
- path search, date range, recommendation filter
- page detail panel
- memory mode fallback when Supabase env vars are missing
- dependency hygiene notes for audit warnings

For Supabase mode, run `schema/supabase.sql`, then set:

```txt
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

See `docs/supabase.md` for the full Supabase setup.
See `docs/postgres.md` for the plain PostgreSQL setup.

## Stable Interfaces

The public model boundary is intentionally small:

- `SitePruneEvent`: browser event model
- `CrawlPage`: imported crawler model
- `PageDailyStats`: daily aggregation model
- `PageRecommendation`: analysis output model
- `SitePruneModelAdapter`: persistence boundary

```ts
interface SitePruneModelAdapter {
  insertEvents(events: SitePruneEvent[]): Promise<void>;
  upsertCrawlPages(pages: CrawlPage[]): Promise<void>;
  listPageDailyStats(range: { from: string; to: string }): Promise<PageDailyStats[]>;
  listCrawlPages?(): Promise<CrawlPage[]>;
}
```

This keeps future changes contained. A new DB backend should implement the adapter instead of changing the tracker, importer, or analysis engine.

## Package Strategy

The initial npm package name is `site-prune`.

```sh
npm install site-prune
```

The name was checked against the npm registry on 2026-05-21 and was not published at that time. Future package splits can use scoped packages if the project grows:

- `@siteprune/client`
- `@siteprune/core`
- `@siteprune/next`
- `@siteprune/dashboard`

## Adapters

Memory:

```ts
import { MemorySitePruneAdapter } from "site-prune/adapters/memory";
```

PostgreSQL:

```ts
import { PostgresSitePruneAdapter } from "site-prune/adapters/postgres";
```

Supabase:

```ts
import { SupabaseSitePruneAdapter } from "site-prune/adapters/supabase";
```

## Development

```sh
npm install
npm run build
npm run smoke
npm run size:client
cd examples/next-app && npm audit --audit-level=moderate
cd examples/next-app && npm run build
```

`size:client` checks the browser tracker import graph and fails if it exceeds 10KB gzip. Override the limit with `SITE_PRUNE_CLIENT_GZIP_LIMIT`.
The GitHub Actions workflow runs these checks for the core library and the Next.js example.

See `ROADMAP.md` for the implementation plan.
See `CHANGELOG.md`, `CONTRIBUTING.md`, and `SECURITY.md` for release notes, contribution guidelines, and security policy.
