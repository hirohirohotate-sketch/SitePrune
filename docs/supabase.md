# Supabase Setup

This setup keeps SitePrune data in your Supabase project and sends browser events through your own Next.js route handler.

## 1. Create Tables

Open the Supabase SQL Editor and run:

```sql
-- Copy and paste schema/supabase.sql
```

The Supabase schema enables RLS and creates no anon/auth policies. Use the service role key only on the server.

## 2. Add Environment Variables

Copy the example env file:

```sh
cp examples/next-app/.env.example examples/next-app/.env.local
```

Set:

```txt
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

`SUPABASE_SERVICE_ROLE_KEY` must never be used in client components.

## 3. Wire the Adapter

```ts
import { SupabaseSitePruneAdapter } from "site-prune/adapters/supabase";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
const adapter = new SupabaseSitePruneAdapter(supabase);
```

## 4. Collect Events

Use the Next.js route handler:

```ts
import { createSitePruneRouteHandler, isBotRequest } from "site-prune/next";

export const POST = createSitePruneRouteHandler({
  adapter,
  isBot: isBotRequest
});
```

The browser tracker records the initial `page_view` and SPA route-change `page_view` events by default, so App Router link transitions are counted.
Client queue behavior is bounded by `maxQueueSize`, `maxRetries`, and `dropPolicy`, so failed sends cannot grow unbounded.
`isBotRequest` skips common crawlers and preview tools before events are inserted.
Route errors use a stable `{ ok: false, error: { code, message, field } }` response for validation and storage failures.
Use the optional `rateLimit` hook to connect your own limiter. Blocked requests return `429`, `rate_limited`, and `Retry-After` when provided.

## 5. Import Screaming Frog CSV

Send a CSV export to:

```txt
POST /api/site-prune/import/screaming-frog
```

The example dashboard includes an upload form.
The upload response includes an import report with skipped rows, missing columns, duplicate paths, and warnings.

## 6. Roll Up Daily Stats

Run this in the Supabase SQL Editor:

```sql
SELECT public.site_prune_rollup_daily(CURRENT_DATE - 30, CURRENT_DATE);
```

The dashboard reads `site_prune_page_daily_stats` and combines it with `site_prune_crawl_pages`.

## 7. Run the Example

```sh
cd examples/next-app
npm install
npm run dev
```

Open:

```txt
http://localhost:3000/site-prune
```
