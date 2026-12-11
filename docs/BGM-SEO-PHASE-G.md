# BGM SEO Engine — Phase G

## Status

Implemented on the isolated `preview-phase-g` branch and deployed to the separate Vercel Preview project. Production settings and domain routing were not changed. The dashboard feature flag remains off by default except for this Preview branch.

## Repository audit

- The app is a static storefront with Vercel serverless functions and Supabase-backed catalogue and verified orders.
- `api/store-status.js` sends product-view and checkout-start events to PostHog when configured. It sends a fresh random distinct ID per event; the project token used for event delivery is not a reporting credential. These events cannot support reliable unique visitors or a conversion funnel here.
- `store_orders` contains verified payment state, currency, amount, product ID, live/test environment, paid time and revocation. Buyer email is also stored, but the dashboard query never selects or returns it. Store refunds are represented by revocation, not a refund amount ledger, so refund totals are unavailable.
- Service enquiry briefs remain in the browser until a customer chooses to contact BGM. There is no website enquiry record table to report.
- No Google Search Console API credential is configured for the app. The user-connected Search Console is therefore supported by local CSV import, not a live API call.
- No stable analytics-to-order attribution key is recorded. Organic-attributed sales and cross-source conversion rate are unavailable.

## Implementation

- Added a standalone responsive, accessible admin page named BGM Growth Intelligence. It is noindex/no-store and disallowed in `robots.txt`.
- Added an independent `GROWTH_INTELLIGENCE_ENABLED` feature flag, default false, and reused the existing server-side `BGM_ADMIN_SECRET`. The credential is held in memory only; API reads are rate-limited and no-store.
- The API uses the existing catalogue serverless function to avoid another function entry. It returns published product identity/category and aggregated live, paid, non-revoked orders for at most the latest 366 days. It selects no buyer identifiers and never returns individual orders. Store test payments are excluded. A missing order source is reported as unavailable.
- Gross totals stay grouped by currency and use stored minor units. Product, category, date, country (when imported), query, source, currency and comparison controls only affect metrics for which the data supports those dimensions.
- Search Console CSVs are read in the browser, bounded to 2 MB and never uploaded or persisted. Supports exported Queries, Pages, Countries and Date rows. Weekly SEO exports require Date rows. Imported aggregate Query/Page/Country CSVs retain their own report date range.
- Added synthetic demo mode, clearly labelled in the UI and in exports. Demo data has no database writes and cannot be combined with a Search Console import.
- Added print view and CSV exports for search, weekly SEO, monthly acquisition, sales, product performance, country activity, conversion data status and the SEO issue register.
- The static issue register labels the owner-supplied 5 December indexing snapshot and 3 December sitemap snapshot as dated evidence rather than current live status.

## Files

Created: `growth-intelligence.html`, `growth-intelligence.css`, `growth-intelligence.js`, `lib/growth-intelligence.js`, `lib/growth-intelligence-api.js`, `tests/growth-intelligence.test.js`, `tests/growth-intelligence-api.test.js`, and this report.

Modified: `api/catalog.js`, `lib/config.js`, `scripts/build.js`, `scripts/check.js`, `.env.example`, `robots.txt`, and `vercel.json`.

## Database and environment

No database change or new table is required. The read path uses existing `products` and `store_orders` only.

The isolated `preview-phase-g` Vercel branch has `GROWTH_INTELLIGENCE_ENABLED=true`; the existing Preview `BGM_ADMIN_SECRET`, Supabase credentials, and `DELIVERY_SECRET` are reused server-side. The feature flag is not enabled for Production. No Search Console OAuth or PostHog reporting credential is needed for CSV-based operation.

## Metric definitions and limits

- Search clicks and impressions come from the imported Search Console report; neither means website sessions.
- CTR is clicks divided by impressions. Average position is weighted by impressions where position values exist.
- Indexed pages are unavailable in this dashboard; a Search Console performance export is not an indexing report.
- Verified purchases are live orders with `status=paid` and no revocation. They are not checkout attempts.
- Gross sales sum stored paid order minor units. It is not profit and does not deduct refunds, expenses, taxes or commissions.
- NGN and USD are never added together. Refund amounts, organic-attributed revenue, unique organic visitors, product views, checkout starts and persisted enquiries are unavailable.
- Country imports represent Search Console activity. They do not prove customer purchases or leads from those countries.
- Live order reporting is bounded to 10,000 rows / 366 days and marks the 10,000-row cap if reached.

## Validation

- Focused Phase G tests cover live/test, pending and revoked-order filtering; currency separation; Search Console CSV parsing; admin authorization; feature-flag behavior; no-store responses; exclusion of email and service credentials from API output; and demo-mode separation.
- `npm.cmd test`: **168 passed, 0 failed**, including existing checkout/payment, delivery, product comparison, Campus preview and SEO tests.
- `npm.cmd run check`: passed for **105 JavaScript files**.
- `npm.cmd run build`: passed and produced **27 public assets**. The built admin page contains noindex metadata, is disallowed by `robots.txt`, and includes the browser metric parser.
- Vercel configuration JSON parsed successfully. No Production deployment was performed.
- Vercel Preview deployment `dpl_D8cT9Q7NkeMSXJuasmfuWRRL8GvC` built from `b75261d3bc7cac80f42142732830284cf105f167` and reached **READY**. The page returned HTTP 200 with `X-Robots-Tag: noindex, nofollow, noarchive` and `Cache-Control: no-store`.
- An unauthenticated dashboard API request returned HTTP 401 with `Cache-Control: private, no-store`. The authenticated live-data response was not manually exercised because the Preview admin credential is intentionally not displayed in the report.
- No real payment, Search Console mutation, analytics event write, or Production operation was performed.

## Deployment and rollback

1. Preview link: https://bgm-digital-solutions-sl4g-git-preview-phase-g-babatunde1.vercel.app/growth-intelligence.html
2. Vercel SSO protects the Preview deployment. Choose **View demo** to inspect synthetic metrics; use the existing Preview BGM admin key to request live catalogue/order summaries.
3. Production has not been changed. Never add the feature flag or admin credential to Production without separate explicit approval.
4. Roll back by setting `GROWTH_INTELLIGENCE_ENABLED=false` for the `preview-phase-g` branch or reverting the Phase G branch. No data migration or stored CSV cleanup is needed.

## Known limitations

Live GSC, PostHog reporting, indexing, refund amount, enquiry, country-purchase and organic-revenue integrations are unavailable. Those cards say so directly rather than treating missing data as zero. CSV imports last for the current browser session only.
