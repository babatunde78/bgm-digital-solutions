# BGM SEO Phase C — Product keyword intelligence

**Status:** internal keyword workspace prepared; no customer-facing content changed or published.

## Evidence and limits

The published BGM catalogue was read from the public production catalogue endpoint on 5 December 2026. The register covers its 39 live product IDs and the six existing custom-service topic routes. Product and service names, summaries and customer-problem source text come from those existing records.

The live Search Console Web report was reviewed on 5 December 2026 for 6 November–3 December 2026 (28 days). It shows 14 clicks, 103 impressions, 13.6% CTR and average position 5.9. The three visible query rows are branded: `bgm solutions` (10 clicks, 22 impressions), `bgm solution` (1, 4), and `bgm digital` (0, 3). These rows account for only 11 clicks and 29 impressions; the remaining aggregate activity has no visible query term, so no missing term is inferred. Product keyword phrases therefore remain **unverified suggestions**. The register contains no search-volume, competition or product-ranking claims. Geographic targets are suggestions based on BGM's stated Nigerian market, not verified query demand.

The Pages report shows `https://www.bgmsolutions.site/` with 12 clicks and 95 impressions. The existing School Fee Reconciliation product URL has 0 clicks and 12 impressions. Filtering the report to that page shows **no visible query rows** for both the 28-day and three-month selections; the three-month selection only displays 5 November–3 December, so it adds no older history. Its average position is 7.4 and CTR is 0% for those 12 impressions. This small page-level sample does not reveal search intent or verify a product keyword. Search Console also lists the apex host and HTTP host variants, plus homepage fragment URLs. Review canonical consolidation separately before making any URL changes. Page rows are recorded individually in the register and should not be summed as if they were the aggregate report.

The School Fee Reconciliation record includes a pending, internal metadata wording suggestion using only the verified catalogue facts. It is not published and does not claim that a title change will improve clicks. Wait for query evidence or more page data, then review and approve the wording before any public metadata change.

Search Console's Sitemaps screen was also observed on 5 December: `sitemap.xml` status **Success**, last read 5 December, 43 discovered pages. “Discovered” does not mean indexed. The earlier Page indexing screenshot (last updated 30 November) showed 3 indexed and 15 not indexed; that older snapshot is not presented as current status. The GSC Wizard connector could not be used because it requires an active subscription; the owner-authorized Search Console browser session provided the evidence above without that connector.

## Keyword workspace and page map

The version-controlled draft register is [config/seo-keyword-register.json](../config/seo-keyword-register.json). It has 45 records: one for each live product and one for each of the six service topic pages. Each record includes primary, secondary, long-tail, commercial, transactional, informational, industry and geographic suggestions; customer-problem source text; the existing canonical URL; related Phase B landing pages; a current metadata preview; evidence status; draft/approval state; and a last-reviewed date.

Product detail pages remain the canonical destination for product-specific and purchase-intent searches. Existing /solutions/... pages act as supporting category and problem-intent pages. The six /services/<topic>.html pages remain canonical for custom-service enquiries. No new URL is proposed. The Phase B taxonomy is the source of internal links between the solution hub, categories, topics and product details.

The register explicitly groups possible overlaps for rental management, settlement reconciliation, university bursary products, research workflows and quotation/document tools. These are review warnings, not confirmed cannibalization. They direct editors to keep distinct products on their existing canonical detail pages and use the existing topic page to explain which product fits each workflow. The visible branded searches should be reviewed against the homepage first; a query-to-page association has not yet been confirmed.

## Metadata and conversion recommendations

The metadata preview records the current catalogue-backed product title and description, and the current service-page title and description. Keep them as the safe baseline. Review the proposals against query exports before changing public metadata or product copy. This phase does not edit product descriptions, compatibility, prices, offers, structured data or product names.

Continue linking each solution page to the relevant product details, demonstrations and existing sample files. The service pages already link to quote preparation, demonstrations and WhatsApp/email enquiries. Preserve existing checkout and secure sample/download behavior. Product-specific FAQs and image alt text should be revised only when supported by the published product facts and approved copy.

## Administration and security

Repository inspection found no general storefront administrator dashboard or authenticated SEO content-management surface. Existing operational endpoints use scheduled-job authorization and are not an administrator workspace. Adding a web dashboard or database table would introduce new privileged access and is unnecessary for this first evidence-gathering phase. The register therefore stays in the source repository under review status and outside the public build. It has no public route, API, database migration or secrets.

The checker in [scripts/check-seo-keyword-register.js](../scripts/check-seo-keyword-register.js) validates record states, evidence labels, route construction, unique IDs and canonical paths. It reports duplicate primary phrases and declared related-target groups for human review.

## Files and verification

- Added the keyword register, validation module, checker, regression tests and this report.
- No product, service, price, catalogue, payment, delivery or database behavior changed.
- Run node scripts/check-seo-keyword-register.js to validate the internal register.
- Run node --test tests/seo-keyword-register.test.js for the focused regression checks.
- Full non-regression suite passed: 141 tests, 0 failures. The syntax/configuration check passed for 94 JavaScript files.
- Production build completed with 20 public assets. Confirmed the keyword register was absent from the public build.
- No Preview deployment or production change was made.

## Next evidence needed

Next, monitor the School Fee Reconciliation page until Search Console exposes query rows or a more useful history window. Then check which terms generated impressions, compare the prior period, and review the pending title/description suggestion against that intent. Keep keyword suggestions in draft until the mapping is supported. The sitemap has been read successfully, but Search Console reports 43 discovered pages; indexing still needs separate verification.
