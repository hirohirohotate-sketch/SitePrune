# SitePrune Next.js Example

This example shows the smallest useful SitePrune setup:

- `POST /api/site-prune` receives tracker events.
- `POST /api/site-prune/import/screaming-frog` imports a Screaming Frog CSV export.
- `/site-prune` renders pruning recommendations.
- The client tracker records initial page views and App Router route changes automatically.
- The event route uses `isBotRequest` to skip common crawlers.
- The CSV import route returns a validation report for skipped rows, missing columns, and duplicate paths.

## Implementation Examples

- Tracker provider and `useSitePrune` hook: `app/site-prune/tracker-provider.tsx`
- Initial page view, active time, scroll depth, click tracking: `app/layout.tsx`
- CTA auto-tracking with `data-site-prune-cta`: `app/blog/react-seo/page.tsx`
- Custom event tracking with `trackEvent`: `app/components/download-button.tsx`
- Internal link tracking: `app/blog/internal-linking/page.tsx`
- Outbound link tracking: `app/blog/react-seo/page.tsx`
- Route handler with bot filtering and rate limiting: `app/api/site-prune/route.ts`
- Demo memory rate limiter: `lib/rate-limit.ts`
- Screaming Frog CSV import route: `app/api/site-prune/import/screaming-frog/route.ts`
- Dashboard and import report UI: `app/site-prune/page.tsx`

## Environment

For a quick local demo, no environment variables are required. The example falls back to `MemorySitePruneAdapter`.

For Supabase, run `schema/supabase.sql` in the Supabase SQL Editor, then set:

```txt
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
```

Then install the client in your app:

```sh
npm install @supabase/supabase-js
```

## Dependency Hygiene

This example pins `postcss` through `overrides` because current Next.js 15 releases can install a transitive PostCSS version flagged by `npm audit`.

```json
"overrides": {
  "postcss": "^8.5.10"
}
```

Do not use `npm audit fix --force` blindly here; it may downgrade or otherwise rewrite framework versions in a way that breaks the example. Prefer targeted overrides or framework upgrades.

Run the rollup after events are collected:

```sql
SELECT site_prune_rollup_daily(CURRENT_DATE - 30, CURRENT_DATE);
```

For plain PostgreSQL setup notes, see `../../docs/postgres.md`.
