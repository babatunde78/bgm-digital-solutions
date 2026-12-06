# BGM Phase A technical SEO audit

**5 December 2026 · `feat/seo-phase-a` · Production rollout verified**

Phase A uses the existing public catalogue projection and product URLs. The branch was created at baseline commit `4c0c0a3` with the existing uncommitted work preserved in the working tree. Review and stage the Phase A hunks separately in files that already had edits. See the [pre-change baseline](BGM-SEO-BASELINE.md) for the wider storefront inventory and original test failure.

## Issue register

| Priority | Verified finding | Phase A action or recommendation |
| --- | --- | --- |
| High | The initial product HTML has a generic title and description, a loading state and no product body. The original client renderer supplies the title, description and canonical after the catalogue arrives. | Serve the published product name, category, summary, description and displayed price in the initial response. Retain the existing client interface, checkout and catalogue fetch. |
| High | Production sitemap returned 11 URLs. The public catalogue returned 39 published entries at the time of inspection. The working-tree static sitemap has 18 entries. | The production route reads the live public catalogue, deduplicates canonical product URLs and includes four public static pages. An upstream failure returns a retryable 503 rather than publishing an incomplete sitemap. |
| High | Search Console property data and Google-selected canonicals could not be verified. The connected tool refused property discovery because its trial or subscription was inactive. Repository inspection established public sitemap discovery but no active submission automation. | Use the existing Google Search Console property directly and record the baseline before release. No connector subscription is needed for manual submission, inspection or export. |
| Medium | The four indexable static templates have unique titles and descriptions. Campus Documents lacked a canonical. The inspected storefront templates had no Open Graph, X card or JSON-LD metadata. | Add canonical and social metadata at build time. Preserve existing titles and descriptions. Add server-generated Product, Offer and BreadcrumbList markup on published product pages and Organization and WebSite markup on the homepage. |
| Medium | Eight production probes returned HTTP 200 with zero redirect hops. Both `/` and `/index.html` returned the same body size, and the source canonical points to `/`. Product `id` is required. Tracking parameters can produce equivalent product URLs. | Preserve paths, IDs and case behavior. Product canonicals contain only `id`, alongside the established homepage canonical. Redirect recommendations remain approval-gated. |
| Medium | The public robots file allows crawling and links to the canonical sitemap. The confirmation template has `noindex,nofollow`. Missing products depended on JavaScript to declare `noindex`. | Keep [robots.txt](../robots.txt#L1) as-is so crawlers can read page directives. Add `noindex` to the initial missing-product response. Preserve payment-page restrictions and site security headers. |
| Medium | Internal navigation links from the homepage to Campus Documents and from Campus Documents to Campus Bursary. Product cards link to product URLs once catalogue JavaScript runs. The inspected built templates had no unresolved same-origin static resource targets or same-page fragments. | Product URLs now have explicit sitemap discovery. A full rendered and external-link crawl remains a recommendation. No public orphan or redirect chain was established in the checked sample. |
| Medium | The homepage and each other inspected static destination had one H1, with H2 and H3 levels in order. The product template acquired its H1 from JavaScript. The two static images in the six audited built templates both had alt attributes. The client product cover sets alt text and dimensions. | Preserve heading hierarchy and image treatment. Initial product HTML now provides the H1. Verify product images and accessible names across the rendered catalogue in Preview. |
| Medium | Responsive CSS includes 760 px and 480 px breakpoints. The hero already uses priority loading, cards use lazy loading and explicitly sized images, and detail covers are prioritized after render. | Preserve layout and current image strategy. Verify the transient server-rendered detail, menu, comparison and checkout at mobile and desktop widths in Preview. |
| Medium | Storefront product scripts load in sequence and the browser fetches the full catalogue for current checkout state and bundle comparisons. Production field LCP, INP and CLS were unavailable. | Keep browser behavior and dependencies. The new product handler makes one filtered catalogue read and sends no new browser script. Measure the net latency and layout change in Preview before promotion. |
| Low | A cached production support-page view displayed a different mailbox from the homepage. | Confirm intended support routing with the owner. Phase A preserves the existing support and contact links. |

No critical SEO failure was confirmed by the available evidence. Functional checks use the fixture and environment boundaries below.

## Existing URL inventory

| Paths | Crawl and canonical treatment |
| --- | --- |
| `/`, `/index.html` | Both served on production. The declared and sitemap canonical is `/`. Both paths are preserved. |
| `/support.html`, `/campus-bursary.html`, `/campus-documents.html` | Public HTML, self-canonical, included in sitemap. The Campus landing pages and catalogue product details continue to have separate purposes and URLs. |
| `/product.html?id=<published identifier>` | Public canonical detail pattern. Only verified request-time published catalogue entries are emitted by the sitemap. Extra query parameters stay functional and are omitted from the canonical. Missing or unpublished identifiers are omitted from the sitemap and produce a `noindex` shell. |
| `/payment-success.html` and its purchase reference or support variants | Existing confirmation, lookup and recovery flow. Excluded from sitemap and marked `noindex,nofollow`. |
| `/404.html`, `/robots.txt`, `/sitemap.xml`, static assets and sample PDFs | Error, discovery or resource endpoints. Excluded as sitemap entries. The existing public sample access is preserved. |
| `/api/*` | Catalogue, static HTML and XML adapters, session, verification, webhook, purchase recovery, download and operator endpoints. Excluded as sitemap entries. Existing permissions still apply. |

Public catalogue identifiers returned by production on the audit date. Combine each identifier with `/product.html?id=` to get its existing URL. The list records catalogue membership without asserting that Google indexed the URLs.

```text
500-business-prompts
ai-side-hustles
aluminium-job-costing
bakery-recipe-costing
batch-and-balance
bgm-collections-bank
budget-cashflow-planning
campus-bursary-documents
campus-bursary-full-excel
campus-bursary-package-a
campus-bursary-package-b
client-pack-assembler
contractor-cash-flow-planner
drinks-stock-customer-book
first-upwork-client
five-guide-bundle
furniture-quote-invoice
herbal-plant-research-workbook
interactive-customer-sales-order-receivables
interactive-inventory-stock
interactive-sales-business-performance-tracker
nigeria-small-employer-payroll
nursing-mathematics-mastery
paint-job-ledger
questionnaire-data-checking
questionnaire-research-design-alignment
questionnaire-scale-scoring
remote-job-2026-2027
rental-income-arrears-ledger
rental-payout-dashboard
rent-clear
rent-collection-owner-payout-manager
sales-settlement-reconciler
sales-to-bank-reconciliation-assistant
scholarships-abroad
school-fee-reconciliation
smartquote-offline
social-seller-bookkeeping
training-certificate-generator
```

### Deferred URL proposal

The only verified duplicate worth considering is `/index.html` → `/`. If approved, add one permanent server redirect, preserve supported tracking parameters, keep the destination's self-canonical and the sitemap entry at `/`, and update any internal links pointing to `/index.html`. Expect recrawling and possible temporary changes to indexed URLs as signals consolidate. Established product identifiers already provide descriptive slugs within `id`, so Phase A proposes no product-path migration. Use lowercase descriptive hyphenated slugs for future public pages and review them before publication. [Google's ecommerce URL guidance](https://developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites)

## Structured data and security validation

- The generated HTML parsed as one JSON-LD graph per tested page. The homepage identifies BGM and the official email. Product breadcrumbs have ordered items pointing to the collection homepage and the canonical product. Product names, descriptions, categories and identifiers come from the published catalogue.
- Offer prices come from the same payable amounts the storefront displays, converted from minor to major currency units. Offers appear only when the public catalogue says checkout is available. USD reference prices are never used as offers. No ratings or reviews are emitted. The generation tests verified the currency, amount, availability, missing-product directive and script-safe escaping.
- Product-specific sharing images use existing public asset paths. Future products, and the currently unmapped performance tracker, use the BGM social card fallback. Product structured data omits the image when a product-specific asset is unavailable. Product-specific tags take precedence over static defaults. The category is used in structured data and is a description fallback without creating category pages.
- The build check verified all configured sharing images exist in the output, and that neither server code nor stale copies of the rewritten routes are statically hosted. The product function uses the same published-data projection as the existing endpoint. No private Blob path, order data or credential is serialized, and catalogue text is escaped for HTML and JSON-LD.
- Google Rich Results and Merchant Listing eligibility remain unverified on a deployed URL. Run the Rich Results Test in Preview where accessible, then inspect the public URL after an approved release. Check product image, price and currency in the rendered page against the markup. [Product structured data](https://developers.google.com/search/docs/appearance/structured-data/product-snippet) · [Merchant listing structured data](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing)

## Performance comparison

The production baseline returned first-byte times of 1.036 s on the homepage, 0.491 s on the sample product and 0.476 s on the sitemap in one set of HTTP requests. These are single probes. The Phase A output was measured locally against the corresponding source with gzip, and the product sample used synthetic catalogue data.

| Response | Before / after raw bytes | Before / after gzip bytes |
| --- | ---: | ---: |
| Homepage | 15,682 / 17,253 | 5,202 / 5,480 |
| Support | 4,658 / 5,697 | 1,939 / 2,099 |
| Campus Bursary | 6,132 / 7,292 | 2,618 / 2,774 |
| Campus Documents | 11,548 / 12,779 | 4,069 / 4,232 |
| Product fixture | 3,629 / 5,714 | 1,503 / 2,008 |

The storefront `app.js`, catalogue loader, site script and product script total about 57 KB raw after the change. No SEO browser script, image download or third-party call was added. Static pages retain CDN delivery. The sitemap enables five minutes of shared caching and product HTML remains uncached for publication and price freshness. The server query may add product TTFB. Compare cold and warm Preview product requests and run mobile and desktop Lighthouse before rollout. Record LCP and CLS from repeatable lab runs, and use field data for INP and real-user Core Web Vitals when available. Browser layout shift and field performance were not measured in this audit.

## Search Console checklist

Owner-provided Search Console screenshots establish a pre-production baseline for `sc-domain:bgmsolutions.site`. The Performance report has **28 days** and **Web (text)** selected and shows **14 clicks, 103 impressions, 13.6% CTR and 5.9 average position**. The chart indicates 6 November through 3 December 2026, inferred from the first axis date and selected duration. The Page indexing report shows **3 indexed pages and 15 not indexed pages** under **All known pages**, last updated 30 November 2026.

The 5 December coverage export breaks down the 15 exclusions as follows. Source: `bgmsolutions.site-Coverage-2026-12-05.xlsx`, **Critical issues**, rows 2–5.

| Search Console reason | Pages | Validation |
| --- | ---: | --- |
| Discovered – currently not indexed | 10 | Not started |
| Page with redirect | 3 | Not started |
| Excluded by ‘noindex’ tag | 2 | Not started |
| Crawled – currently not indexed | 0 | Passed |

The three nonzero reasons sum to 15. The export supplies counts without affected URL examples. After an approved release, prioritize inspection of discovered URLs that should be indexed and confirm which redirects and `noindex` directives are intentional before changing them.

1. Open the verified BGM Search Console property. In **Performance → Search results**, select Web and export the latest complete 28 days plus the preceding 28 days. Save clicks, impressions, CTR and average position with dates, and export pages, queries, Nigeria versus other countries, and mobile versus desktop views. Baseline values remain pending owner access or export.
2. In **Indexing → Pages**, save indexed and excluded counts and leading exclusion reasons. In **URL Inspection**, sample the homepage, a Campus landing page, an existing sitemap product and a newly covered published product. Record crawl status, fetch status, indexing permission, submitted sitemap, user-declared canonical, Google-selected canonical and last crawl. Use the live test and inspect HTML or screenshot where available. Do not enter customer-specific purchase URLs. Confirm generic private and payment pages from HTTP directives instead. [URL Inspection Help](https://support.google.com/webmasters/answer/9012289/) · [Page indexing report](https://support.google.com/webmasters/answer/7440203)
3. After an approved production release and successful HTTP checks, open **Sitemaps** and confirm the status of `https://www.bgmsolutions.site/sitemap.xml`. Submit that URL if absent or if an updated fetch is needed. Record status, last-read date and discovered pages. [Sitemaps report](https://support.google.com/webmasters/answer/7451001)
4. Review sitemap status and representative canonicals weekly during rollout. Compare settled 28-day windows for search performance and review Google enhancements and Core Web Vitals when available. Record the release date and monitor checkout and purchase events separately in the existing analytics. Search Console clicks alone cannot establish attributed sales. [Search Console reports](https://support.google.com/webmasters/answer/9133276)

## Non-regression and release

- **Created** [lib/seo.js](../lib/seo.js), [lib/seo-product-response.js](../lib/seo-product-response.js), [lib/seo-sitemap-response.js](../lib/seo-sitemap-response.js), [tests/seo-phase-a.test.js](../tests/seo-phase-a.test.js) and this report.
- **Modified** [app.js](../app.js#L162), [api/catalog.js](../api/catalog.js), [lib/catalog.js](../lib/catalog.js#L23), [scripts/build.js](../scripts/build.js#L4), [scripts/dev.js](../scripts/dev.js) and [vercel.json](../vercel.json#L8). Vercel rejected the two additional functions under the existing 12-function plan limit. Both SEO responses now dispatch through the existing catalogue function. Its regular JSON response is covered by tests and confirmed in Preview. No migrations, new environment variables, paid services or changes to payment, fulfillment or storage code. The legacy [sitemap.xml](../sitemap.xml) remains available to the local read-only mode and for rollback.
- **Local validation.** Syntax and configuration checks passed for 99 JavaScript files. The isolated build completed and produced 16 top-level static files, with product and sitemap handled dynamically. A local HTTP smoke test with a synthetic Supabase fixture passed eight checks covering the homepage, Campus Documents, robots, sitemap, published product with a tracking query, missing product, payment confirmation directives and catalogue API. The final suite ran 172 tests, with 171 passing. The sole failure matches the pre-change baseline. The school-fee test expects draft and delivery disabled, while the existing import definition is published and delivery-ready. The Campus preview regression detected during Phase A was fixed and its focused checks passed.
- **Preview evidence.** The protected [Vercel Preview](https://bgm-digital-solutions-jmhkifhmr-babatunde1.vercel.app) built from an isolated copy of production commit `ba564363de22637b9df8e0376c70e31fcf6c379a` with the Phase A changes applied. The candidate kept that revision's storefront files and derived 31 product sharing images from its visible covers and verified public build assets. Other products use the BGM fallback. No Git push or production promotion was performed.
- **Preview checks.** Ten authenticated read-only HTTP requests returned 200, including the catalogue, sitemap, published and missing product routes, homepage, confirmation shell, robots, support, Campus Documents and sample sharing image. The sitemap had 43 unique canonical URLs matching all 39 published catalogue entries plus four static pages. The sampled product's initial HTML matched catalogue name, description and price. Rendering with the Preview catalogue and app script kept one canonical and a disabled checkout button. Product and breadcrumb structured data, homepage graph, and missing-product and confirmation indexing restrictions were verified. All 52 focused tests passed on the isolated candidate, including synthetic checkout, verification, recovery and download checks.
- **Browser acceptance.** Microsoft Edge rendered the captured Preview homepage and AI Side Hustles product with the deployed build assets and Preview catalogue at 390 px and 1440 px. Both widths had no horizontal overflow. Catalogue search returned the matching card, the mobile menu opened, and the hydrated product title and cover loaded while checkout stayed disabled on the SEO Preview.
- **Dedicated checkout acceptance.** A separate protected Preview used Paystack test mode and disabled email through deployment-scoped settings. A synthetic NGN 12,000 order first returned pending with no download links. After the owner completed the hosted test payment, the original purchase session repeatedly verified the same order as paid. Its signed link returned a 4,595,588-byte private ZIP that passed archive integrity checks. Lookup by paid reference without the purchase session and download with an invalid token both returned HTTP 401. The download link is a short-lived bearer credential. No real payment or production configuration change was made. [Paystack test payment documentation](https://paystack.com/docs/payments/test-payments/)
- **Remaining acceptance.** Direct webhook delivery, comparable timing samples, visual review beyond the two browser smoke-test routes, administration and analytics acceptance, and URL-level Search Console inspection remain open. The aggregate Search Console baseline is recorded above.
- **Rollback.** Keep the existing production release active while Preview is under review. If a later approved rollout regresses routing, rendering or crawlability, restore the previous Vercel deployment. For the source rollback, revert the isolated Phase A commit or patch, including the Vercel rewrites and build exclusions, to restore the static product shell and sitemap. Preserve concurrent storefront edits. No database rollback is required.
- **Production release.** With owner approval, the isolated SEO Preview source based on `ba564363de22637b9df8e0376c70e31fcf6c379a` was built with Production settings and staged without assigning the live domain. The separate Paystack test candidate was excluded. Staged checks confirmed 43 canonical sitemap URLs, exact parity across 39 public catalogue records, and matching sample offer and checkout amounts. The custom domain still served the previous 11-entry sitemap before promotion. Vercel then confirmed the [promoted deployment](https://vercel.com/babatunde1/bgm-digital-solutions/7dB8a3HV2S6WPwXDkKXM6eourST1) as the live target. For rollback, the previous live deployment was [READY before promotion](https://vercel.com/babatunde1/bgm-digital-solutions/Gq16WesttvkjmgZgWcfJVjrqypU5). No Git push, migrations, environment changes or live payment were performed.
- **Live verification.** Ten public GET checks returned 200. The live sitemap contained 43 unique URLs, all 39 catalogue payload records matched the pre-release snapshot, and the sampled product's canonical excluded the tracking parameter. Homepage and product structured data, sample offer pricing, the robots sitemap reference, missing-product `noindex`, and purchase confirmation `noindex,nofollow` passed. Search Console sitemap processing and URL-level indexing remain to be verified.
- **Search Console sitemap snapshot.** The owner-provided Sitemaps screenshot shows the canonical sitemap was submitted on 7 November 2026 and last read on 3 December 2026 with status **Success**, 13 discovered pages and zero discovered videos. That read predates the 5 December rollout. Confirm a new last-read date after the rollout before comparing Google's discovered-page count with the current 43 URLs.
