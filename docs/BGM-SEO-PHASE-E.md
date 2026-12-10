# BGM SEO Engine — Phase E

## Outcome

Implemented an isolated, private content preparation workspace on the dedicated `preview-phase-e` branch. It supports research, drafting, quality review, human approval, revision history, editorial targets, calendar planning, manual prompt copy, and JSON import/export. It has no automatic publishing action. The feature flag defaults to off, and Production was not deployed or changed.

## Repository audit and protections

- Phase D was the starting point (`preview-phase-d`, commit `91ed73a`), which records 142 passing tests and existing product, comparison, Campus video-preview, checkout and secure delivery coverage.
- The storefront has an existing service-role database layer and persistent rate limiter, but no web administrator login. The existing `BGM_ADMIN_SECRET` credential is reused for the workspace; the background-job `CRON_SECRET` is not reused. `SEO_CONTENT_WORKSPACE_ENABLED` remains off by default.
- There is no configured/approved AI provider or AI dependency. Draft and review prompts are local templates; copying them does not call an AI API.
- `seo-content.html` is a standalone, noindex page and is excluded from the sitemap. Its browser code keeps the admin credential in memory only. All draft data and prompts are returned by an authenticated, no-store API.
- Three additive tables have row-level security and no `anon` or `authenticated` grants. The service role is used only by the server API. Revision updates use one SQL function and optimistic revision checks.
- The primary Vercel project attached to the live domain shares its Preview/Production Supabase target. A separate `bgm-digital-solutions-sl4g` Preview project uses the isolated `BGM Digital Solutions Preview` database; its catalogue endpoint and the database both report the same 39 published products. Phase E is being deployed only through that isolated Preview project.

## Features

- Content types: product descriptions, SEO titles and descriptions, FAQs, comparison and problem/solution articles, tutorials, industry landing content, buying guides, educational articles, internal link recommendations, social drafts, and email drafts.
- Fields: title, product, audience, primary/secondary keywords, intent, body, source URLs, fact verification, SEO preview, approval state, and planned date.
- Approval requires a prior quality-review state, verified facts, source references, and no blocking checks. The state is still only eligible; there is no publishing route.
- Quality checks flag exact duplicate text, missing/invalid sources, unverified facts, low-value drafts, absolute claims, mismatched catalogue prices/currencies, invalid product links, unknown internal routes, keyword repetition, testimonial evidence needs, and external links needing human review.
- Calendar supports editable weekly and monthly targets and planned dates. Product planning shows published products whose catalogue records indicate delivery readiness. Phase C Search Console evidence did not establish product-level demand, so the UI labels those demand signals unverified.
- Draft/review prompt templates use only the selected product’s published catalogue facts and supplied sources. Imports are reset to unverified draft status and are processed in bounded batches.

## Files created

- `lib/seo-content-api.js` (dispatched through the existing catalogue function to stay within the Vercel Hobby function limit)
- `lib/seo-content.js`
- `seo-content.html`, `seo-content.css`, `seo-content.js`
- `prompts/seo-content/draft.md`, `prompts/seo-content/review.md`
- `supabase/migrations/202612100001_seo_content_workspace.sql`
- `supabase/rollback/202612100001_seo_content_workspace.sql`
- `tests/seo-content.test.js`, `tests/seo-content-api.test.js`, `tests/seo-content-database.test.js`
- This report.

## Files modified

- `.env.example` — documented the new flag and existing admin credential name only; no secret values.
- `lib/config.js` — checks that the feature is explicitly enabled and the existing admin credential meets the minimum length.
- `scripts/build.js`, `scripts/dev.js` — include the standalone workspace assets.
- `api/catalog.js`, `robots.txt`, `vercel.json` -- route the private API through the existing catalogue function, keep the page out of crawl/index, apply noindex/no-store headers, and include prompt templates with the server function.

Catalogue data, product records, prices, imagery, comparison behavior, product administration, checkout, payments, downloads, customer records, analytics, and service-page content were not changed.

## Database and environment

The migration creates only `seo_content_items`, `seo_content_revisions`, and `seo_content_settings`, plus the `seo_content_save` RPC. It does not alter existing tables or product records. It has been applied to the isolated `BGM Digital Solutions Preview` Supabase project only. Verification found all three tables with RLS enabled, no read grants for `anon` or `authenticated`, and service-role read access. The Production Commerce database was not changed.

Required variables for an enabled environment:

- `SEO_CONTENT_WORKSPACE_ENABLED=true`
- `BGM_ADMIN_SECRET` — the existing Preview administrator credential, at least 32 characters; never put its value in source control or browser storage.
- Existing server-side Supabase URL/service-role credentials and `DELIVERY_SECRET` are used by the current database and rate-limit utilities.

The example remains disabled. Production should stay disabled until separately approved.

## Verification

- Focused Phase E checks: **15 passed, 0 failed**, including migration/RLS/revision behavior, access control, approval transitions, import safety, content checks and non-publication.
- Full existing test suite: **157 passed, 0 failed**. This includes existing checkout/payment, purchase access, product comparison, product pages, service enquiries, SEO metadata, sitemap, and Campus product checks. Payment tests use test fixtures; no real transaction was made.
- `npm.cmd run check`: passed for 99 JavaScript files.
- `npm.cmd run build`: passed; generated 23 public assets. The workspace adds its own page, stylesheet and script; storefront application scripts and payment/download paths were not modified.
- The additive migration was applied only to the isolated Preview database. The Preview deployment was checked after publish; no Search Console request, AI call, or Production change was made.

## Security, performance, and limitations

- API access requires same-origin requests for writes, the existing bearer credential, server-side constant-time comparison, persistent rate limiting, and no-store responses. Errors never log request bodies or credentials.
- RLS tests confirm `anon` and `authenticated` cannot read content tables; only `service_role` can.
- No storefront bundle was changed. The private page assets are not loaded by public pages. No field performance measurement was run.
- Content checks are safeguards, not a substitute for human factual review. External links are not fetched by the app; they are explicitly marked for manual checking. Search volume, ranking, testimonials, and demand are not invented.
- Phase E will remain disabled in the primary domain project and Production. The separate Preview project is isolated and has the Phase E schema, so it is suitable for the requested end-to-end review.

## Preview deployment and rollback

1. Preview deployment: https://bgm-digital-solutions-sl4g-git-preview-phase-e-babatunde1.vercel.app (branch alias for `preview-phase-e`).
2. This is the existing `bgm-digital-solutions-sl4g` project, whose Preview catalogue returns 39 published products from the isolated `BGM Digital Solutions Preview` database. The additive migration is applied there and its table grants/RLS were verified.
3. `SEO_CONTENT_WORKSPACE_ENABLED=true` is set only for the `preview-phase-e` branch. Sign in at `/seo-content.html` using the existing Preview `BGM_ADMIN_SECRET` to exercise authorized draft save, revision and calendar operations. The credential value was not read or disclosed during deployment.
4. Deployment checks passed: workspace HTML returned 200 with `noindex` and `no-store`; unauthenticated `/api/seo-content` returned 401 with `private, no-store`; `/robots.txt` disallows the workspace page; `/sitemap.xml` excludes it; `/api/catalog` returned 200 with 39 products.
5. The full test suite passed after routing the API through the existing catalogue function to remain within the Hobby function limit. This dedicated Preview route change does not alter payment, download, or catalog data behavior.
6. The primary domain project has no Phase E feature flag, and Production was not promoted or modified.

To roll back, first export all drafts from the workspace and disable `SEO_CONTENT_WORKSPACE_ENABLED` for the Phase E Preview branch. If removing the database objects is necessary, run `supabase/rollback/202612100001_seo_content_workspace.sql` against the same isolated development project. That rollback permanently deletes workspace drafts and revision history; retain the export first.

## Readiness

Phase E is deployed to the isolated Vercel Preview project and its public, noindex, sitemap and unauthenticated-access checks are verified. Owner sign-in is needed to verify the authenticated workspace flow. Production and the primary domain feature remain untouched.
