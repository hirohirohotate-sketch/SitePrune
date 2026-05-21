# PostgreSQL Setup

This setup stores SitePrune data in a plain PostgreSQL database and sends browser events through your own server route.

Use this when you are not using Supabase, or when you want to run SitePrune against an existing PostgreSQL instance.

## 1. Create Tables

Run the PostgreSQL schema:

```sh
psql "$DATABASE_URL" -f schema/postgres.sql
```

The schema creates:

- `site_prune_events`
- `site_prune_crawl_pages`
- `site_prune_page_daily_stats`
- `site_prune_page_recommendations`
- `site_prune_rollup_daily(from_date, to_date)`

## 2. Add Environment Variables

For a Next.js app:

```txt
DATABASE_URL=postgresql://user:password@localhost:5432/site_prune
```

Keep this server-only. Do not expose it with a `NEXT_PUBLIC_` prefix.

## 3. Install `pg`

```sh
npm install pg
npm install -D @types/pg
```

## 4. Create the Adapter

`PostgresSitePruneAdapter` only needs a client with a `query(sql, values)` method, so it works with `pg.Pool`, `pg.Client`, or a compatible wrapper.

```ts
// lib/site-prune.ts
import { Pool } from "pg";
import { PostgresSitePruneAdapter } from "site-prune/adapters/postgres";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

export const sitePruneAdapter = new PostgresSitePruneAdapter(pool);
```

## 5. Create the Event Route

```ts
// app/api/site-prune/route.ts
import { createSitePruneRouteHandler } from "site-prune/next";
import { sitePruneAdapter } from "@/lib/site-prune";

export const POST = createSitePruneRouteHandler({
  adapter: sitePruneAdapter
});
```

Your browser tracker sends events to this route. The route validates and normalizes events before inserting them.

To skip common crawlers:

```ts
import { createSitePruneRouteHandler, isBotRequest } from "site-prune/next";

export const POST = createSitePruneRouteHandler({
  adapter: sitePruneAdapter,
  isBot: isBotRequest
});
```

Route errors use a stable `{ ok: false, error: { code, message, field } }` response. Codes include `invalid_json`, `invalid_payload`, `too_many_events`, `invalid_event`, and `storage_error`.

Add a rate-limit hook if the endpoint is public:

```ts
export const POST = createSitePruneRouteHandler({
  adapter: sitePruneAdapter,
  isBot: isBotRequest,
  rateLimit: async (request) => {
    const allowed = await limiter.check(request);
    return allowed ? { ok: true } : { ok: false, retryAfter: 60 };
  }
});
```

## 6. Start the Browser Tracker

```tsx
"use client";

import { createTracker } from "site-prune";
import { useEffect } from "react";

export function SitePruneTracker() {
  useEffect(() => {
    const tracker = createTracker({
      endpoint: "/api/site-prune"
    });

    return () => tracker.destroy();
  }, []);

  return null;
}
```

Add `SitePruneTracker` to your root layout.

The tracker also records `page_view` on SPA route changes by default. This covers Next.js App Router transitions without adding a Next-specific dependency.
Client queue behavior is bounded by `maxQueueSize`, `maxRetries`, and `dropPolicy`, so failed sends cannot grow unbounded.

## 7. Import Screaming Frog CSV

```ts
import { parseScreamingFrogCsvWithReport } from "site-prune";
import { sitePruneAdapter } from "@/lib/site-prune";

export async function POST(request: Request) {
  const csv = await request.text();
  const { pages, report } = parseScreamingFrogCsvWithReport(csv);
  await sitePruneAdapter.upsertCrawlPages(pages);

  return Response.json({ ok: true, imported: pages.length, report });
}
```

The report shows imported rows, skipped rows, missing URL columns, duplicate paths, and row-level warnings.

## 8. Roll Up Daily Stats

Run this on a schedule, or manually before reviewing the dashboard:

```sql
SELECT site_prune_rollup_daily(CURRENT_DATE - 30, CURRENT_DATE);
```

For a CLI/script:

```ts
await pool.query("SELECT site_prune_rollup_daily($1::date, $2::date)", [from, to]);
```

## 9. Analyze Pages

```ts
import { analyzePages } from "site-prune";
import { sitePruneAdapter } from "@/lib/site-prune";

const stats = await sitePruneAdapter.listPageDailyStats({
  from: "2026-05-01",
  to: "2026-05-21"
});
const crawl = await sitePruneAdapter.listCrawlPages();
const recommendations = analyzePages(stats, crawl);
```

## Notes

- SitePrune does not need cookies, IP storage, or fingerprinting.
- Keep `DATABASE_URL` server-only.
- Run rollups before reading dashboard recommendations.
- Add your own rate limiting at the route or middleware layer if the endpoint is public.
