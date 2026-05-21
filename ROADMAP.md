# SitePrune Roadmap

SitePrune is a content pruning analytics library, not a general analytics clone. Keep future work centered on this question:

> Which pages should be kept, improved, merged, noindexed, linked more, or deleted?

## Phase 0: Stabilize the MVP Base

- [x] Define stable public models: `SitePruneEvent`, `CrawlPage`, `PageDailyStats`, `PageRecommendation`.
- [x] Keep persistence behind `SitePruneModelAdapter`.
- [x] Implement browser tracker for `page_view`, `active_time`, `scroll_depth`, CTA, and custom events.
- [x] Implement Screaming Frog CSV importer.
- [x] Implement rule-based score and recommendation engine.
- [x] Add PostgreSQL/Supabase starter schema.
- [x] Add Postgres, Supabase, and memory adapters.
- [x] Add minimal Next.js route/dashboard example.
- [x] Decide package naming before publish: initial package is `site-prune`.
- [ ] Add `CHANGELOG.md`.
- [ ] Add `CONTRIBUTING.md`.
- [x] Add CI for build and smoke tests.

Done when: a clean clone can run `npm install`, `npm run build`, and `npm run smoke`.

## Phase 1: Make the Next.js MVP Usable

- [x] Add a complete runnable `examples/next-app/package.json`.
- [x] Add an example root layout and demo content page.
- [x] Add client tracker provider for App Router.
- [x] Add dashboard empty state.
- [x] Add CSV upload UI for Screaming Frog exports.
- [x] Add dashboard filters: date range, recommendation kind, path search.
- [x] Add sortable table columns: path, score, PV share, scroll, CTA, inlinks.
- [x] Add simple detail view per page.
- [x] Document Supabase setup step-by-step.
- [x] Document Postgres setup step-by-step.

Done when: a user can copy the example, run the SQL, add env vars, collect events, import Screaming Frog CSV, and see recommendations.

## Phase 2: Improve Tracking Quality

- [x] Add SPA route-change tracking helper for Next.js App Router.
- [x] Add internal/outbound click auto-tracking.
- [x] Add CTA auto-tracking via `data-site-prune-cta`.
- [x] Add bot filtering helper with a maintained default regex.
- [x] Add request body validation errors with stable error codes.
- [x] Add rate-limit hook interface for route handlers.
- [x] Add queue retry limit and drop policy.
- [x] Add bundle size check target: client under 10KB gzip.

Done when: default tracking is useful without custom event wiring, while still staying cookie-less and lightweight.

## Phase 3: Strengthen SEO Pruning Signals

- [ ] Expand Screaming Frog column mapping.
- [x] Add importer validation report: missing columns, skipped rows, duplicate paths.
- [ ] Add orphan/low-inlink detection.
- [ ] Add thin-content detection.
- [ ] Add canonical conflict detection.
- [ ] Add non-200 status detection.
- [ ] Add title/H1 duplicate grouping.
- [ ] Add merge candidate grouping by title/H1/canonical similarity.
- [ ] Add configurable scoring profiles: blog, affiliate, docs, media.

Done when: SitePrune gives useful recommendations before waiting weeks for event data.

## Phase 4: Dashboard Productization

- [ ] Move example dashboard into a reusable package or template.
- [ ] Add recommendation tabs: KEEP, IMPROVE, MERGE, NOINDEX, DELETE, LINK_MORE.
- [ ] Add summary cards for top risks and quick wins.
- [ ] Add page detail panel with metrics, crawl data, and reasons.
- [ ] Add CSV export for recommendations.
- [ ] Add manual override/status field: planned, reviewed, fixed, ignored.
- [ ] Add notes field per page.
- [ ] Add before/after tracking for rewritten pages.

Done when: an SEO operator can use the dashboard as a content pruning workbench, not just a report.

## Phase 5: AI Layer

- [ ] Keep AI optional and adapter-based.
- [ ] Define `SuggestionEngine` interface.
- [ ] Add AI prompt input model based on `PageRecommendation`.
- [ ] Add AI output schema for title, intro, internal links, CTA, merge plan, and noindex/delete rationale.
- [ ] Add deterministic fallback for non-AI users.
- [ ] Add OpenAI example integration.
- [ ] Add caching for AI suggestions.
- [ ] Add user-editable AI suggestions.

Done when: AI improves recommendations without becoming required infrastructure.

## Phase 6: Integrations

- [ ] Add Google Search Console importer.
- [ ] Add GA4 import adapter for users who already have historical data.
- [ ] Add sitemap importer.
- [ ] Add WordPress export/import path.
- [ ] Add Shopify content importer research.
- [ ] Add Slack report example.
- [ ] Add scheduled analysis script.

Done when: SitePrune can combine traffic, crawl, and search signals into one pruning model.

## Phase 7: OSS Readiness

- [x] Rewrite README around a 5-minute setup.
- [ ] Add screenshots/GIFs.
- [ ] Add architecture diagram.
- [x] Add sample-site user implementation examples.
- [ ] Add examples for Supabase, Postgres, and memory mode.
- [ ] Add issue templates.
- [ ] Add security and privacy policy.
- [x] Add npm audit/dependency hygiene notes for the example app.
- [ ] Add license headers if needed.
- [ ] Add release workflow.
- [ ] Publish alpha package.

Done when: an outside user can understand the project, install it, run it, and open a useful issue.

## Guardrails

- Do not compete with Umami as a general analytics dashboard.
- Do not add cookies, persistent user identifiers, IP storage, or fingerprinting.
- Do not make AI required for the core workflow.
- Do not let DB-specific code leak into tracker/importer/analysis modules.
- Do not add a new model field unless it has a clear owner and migration path.
- Prefer new adapters/importers over changing stable public models.

## Near-Term Priority

1. Add CHANGELOG and CONTRIBUTING.
2. Add screenshots/GIFs.
3. Add issue templates and security policy.
4. Add release workflow.
5. Add examples for Supabase, Postgres, and memory mode.
