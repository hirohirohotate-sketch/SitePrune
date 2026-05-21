# Changelog

All notable changes to SitePrune will be documented in this file.

## 0.1.0-alpha.0

Initial alpha release candidate.

### Added

- Lightweight browser tracker for `page_view`, `active_time`, `scroll_depth`, `internal_click`, `outbound_click`, `cta_click`, and `custom_event`.
- Automatic SPA route-change page view tracking.
- Bounded client event queue with retry limits and drop policies.
- Stable public models: `SitePruneEvent`, `CrawlPage`, `PageDailyStats`, and `PageRecommendation`.
- Rule-based page scoring and pruning recommendations.
- Screaming Frog CSV importer.
- Screaming Frog import validation report with skipped rows, missing URL columns, duplicate paths, and warnings.
- Next.js route handler helper.
- Stable route error responses and error codes.
- Bot filtering helpers.
- Optional route rate-limit hook with `Retry-After` support.
- Memory, PostgreSQL, and Supabase adapters.
- PostgreSQL and Supabase SQL schemas.
- Daily rollup SQL function.
- Next.js example app with user implementation examples.
- Example dashboard with filters, sortable columns, page details, and CSV import diagnostics.
- Client bundle size check with a 10KB gzip target.
- GitHub Actions CI for build, smoke tests, client size, example audit, and example build.

### Notes

- This is an alpha. Public model names are intended to be stable, but package boundaries and dashboard APIs may still change before a stable release.
- SitePrune is focused on content pruning decisions, not general analytics replacement.
