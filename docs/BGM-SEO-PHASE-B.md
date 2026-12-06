# BGM Phase B solutions architecture

**Branch** `feat/seo-phase-b` · **Status** storefront restoration and Phase B verified in Production

## Baseline and root cause

Vercel resolved `www.bgmsolutions.site` to ready Phase A deployment `dpl_7dB8a3HV2S6WPwXDkKXM6eourST1`. Phase B started from the exact Phase A release source over storefront commit `ba564363de22637b9df8e0376c70e31fcf6c379a` in a separate worktree. The original working directory had independent storefront edits and was left in place. The [Phase A report](BGM-SEO-PHASE-A.md) contains the live verification and Google Search Console baseline. Google’s post-rollout sitemap read and individual indexing verdicts remain open.

Comparing the published catalogue with the Phase A release source identified eight published IDs without storefront cover mappings. Those IDs had existing BGM artwork in the working files or earlier release source. Phase B restores the existing artwork through the same card and product-detail renderer, with the same files available for solution cards and sharing metadata.

| Restored product | Public file |
| --- | --- |
| BGM SmartQuote Offline for Windows | `smartquote-offline-mockup-v1.jpg` |
| Sales-to-Bank Reconciliation Assistant | `sales-to-bank-reconciliation-assistant-mockup.png` |
| Interactive Customer, Sales Order and Receivables Management System | `interactive-customer-sales-order-receivables-v1.png` |
| Interactive Budgeting, Cashflow and Financial Planning Workbook | `budget-cashflow-planning-v1.0.0.png` |
| Interactive Sales and Business Performance Tracker | `interactive-sales-business-performance-tracker-dashboard.png` |
| Interactive Inventory and Stock Management System | `interactive-inventory-stock-mockup-v1.webp` |
| BGM Rent Collection & Owner Payout Manager | `rent-collection-owner-payout-manager-v1.jpg` |
| BGM Rental Payout Dashboard | `rental-payout-dashboard-v17.jpg` |

The approved illustrative payroll sample is also available from the payroll topic at `/assets/payroll-sample-payslip.png`. The existing deployed artwork for other products carries forward.

## Routes and publication

[The taxonomy](../lib/solution-taxonomy.js) defines seven categories with fifteen topic pages. The current 39-product catalogue snapshot generates 23 canonical solutions URLs, including the hub.

| Category path under `/solutions` | Topics |
| --- | --- |
| `education` | University bursary software, school fees management, nursing mathematics practice, academic research tools |
| `accounting-and-finance` | Excel accounting tools, sales-to-bank reconciliation, customer debt management |
| `business-operations` | Payroll and payslips, offline Excel business software |
| `inventory-and-retail` | Inventory and reorder management |
| `property-and-rent` | Rental property management |
| `freelance-and-career` | Freelancer business management, career and study guides |
| `document-and-excel-automation` | Invoice and PDF automation, customized Excel solutions |

Staff cooperative management and pharmacy inventory and expiry management lack published catalogue matches and have no page. Nursing mathematics is presented as educational practice. The university topic links to the existing Campus Bursary comparison rather than replacing that URL or replicating an individual product page.

[Solution rendering](../lib/solutions.js) uses the existing published Supabase catalogue projection for product names, prices, summaries, features and availability. Group pages add task-focused copy, existing images, relevant FAQs, product links, applicable sample links and requirements, and a WhatsApp enquiry. HTML pages have unique titles, descriptions, self-canonicals, social tags and breadcrumb markup. The homepage links to the hub, the hub links to categories, categories link to topics, and all product links target the established `product.html?id=...` URLs. The [existing catalogue function](../api/catalog.js) handles the new rewrites without adding a serverless function. The [sitemap response](../lib/seo-sitemap-response.js) derives pages from the same catalogue snapshot and omits empty or unpublished groups. A catalogue failure returns 503 so a partial sitemap or empty published page is not reported as successful.

Content is managed in the versioned taxonomy by editors with the repository’s existing write access. The optional `state` field accepts `draft` and `archived` for hidden entries, `preview` for protected Preview-only pages with `noindex,nofollow`, or `published`. Published is the default. Only published routes appear in the sitemap. There is no new administrator dashboard, credential, permission or database table.

## Files and validation

- **Phase B additions** [taxonomy](../lib/solution-taxonomy.js), [page renderer](../lib/solutions.js), [HTTP response](../lib/solution-response.js), [responsive styles](../solutions.css), [regression tests](../tests/solutions.test.js), the nine public image files listed above including the payslip sample, and this report.
- **Phase B edits** [homepage navigation](../index.html), [storefront cover mappings](../app.js), [catalogue routing](../api/catalog.js), [SEO and sitemap rendering](../lib/seo.js), [sitemap response](../lib/seo-sitemap-response.js), [build](../scripts/build.js), [development adapter](../scripts/dev.js) and [Vercel rewrites](../vercel.json). The branch also carries forward the exact deployed Phase A changes and its reports.
- **Functional evidence.** Syntax and configuration checks passed. The full suite passed 127 tests, and the eight focused Phase A and B tests passed again after the final publication-state adjustment. The local HTTP check used a synthetic Supabase adapter and the public catalogue snapshot. It returned all 23 solution pages, verified the unchanged canonical detail pattern and existing entry points, and confirmed the sitemap contained 66 unique URLs. All 39 published products are linked from at least one topic, all 39 sharing images exist in the public build, and unreleased cooperative and pharmacy URLs returned 404. The existing Paystack and private delivery flows were exercised by the repository’s synthetic regression tests. No real transaction or remote database modification occurred.
- **Browser evidence.** Headless Edge rendered the homepage and inventory topic at 390 px, 768 px and 1440 px. The sampled routes had no horizontal overflow, the mobile menu opened, and the topic breadcrumb and cover rendered. This was a local browser check against the built files and catalogue snapshot.
- **Security and performance.** Landing pages render read-only from the public product projection, escape catalogue text, and use existing site security headers. A solutions page makes one server-side catalogue read and uses the existing navigation script with a small stylesheet. Cover images are sized and lazy-loaded. The Phase B build produced 17 top-level public files. Production response timings and Web Vitals for the new pages have yet to be measured.
- **Deployed Preview.** The authorized [protected Preview](https://bgm-digital-solutions-qgb6712sr-babatunde1.vercel.app/solutions) returned all 23 solution routes with the expected canonical URLs, headings and product links. The sitemap had 66 unique entries and all 39 catalogue records matched the Phase A snapshot apart from the intentional disabled Preview checkout flag. All eight restored images returned HTTP 200 and appeared in the catalogue cards and existing product detail pages when the deployed storefront script rendered them. The payroll sample was public, the unreleased topics returned 404, and purchase confirmation retained `noindex,nofollow`. No payment, deployment setting change or production promotion was made. The live domain still resolved to the Phase A deployment. [Vercel build record](https://vercel.com/babatunde1/bgm-digital-solutions/GVPp545ksfMbdBBMR4tgiE69dWQn)

## Preview release and rollback

On authorization to deploy Preview, use the existing `babatunde1/bgm-digital-solutions` Vercel project and confirm the worktree path before running the commands below. Use Node 24, the hosting target, and the checked-in lockfile.

```powershell
npm.cmd run check
npm.cmd test
npm.cmd run build
vercel.cmd link --project bgm-digital-solutions --scope babatunde1
vercel.cmd deploy --environment preview
```

At the Preview URL, check the hub, category and child paths, an unknown path, a missing or unpublished product, the catalogue API, and the sitemap. Check the restored covers on the homepage and the existing product detail routes. Compare the sitemap to the Preview catalogue rather than assuming the count is fixed. Exercise navigation, product comparison and checkout gating at three widths. Use the existing synthetic regression coverage and, when an actual provider check is required, the approved isolated Paystack test setup. Keep shared Preview and Production environment values intact.

For a later approved production rollout, stage the verified candidate before promotion and repeat public-route and catalogue checks on the live domain. A regression can be rolled back to the prior verified deployment, currently Phase A `dpl_7dB8a3HV2S6WPwXDkKXM6eourST1`. Source rollback removes the Phase B routes and homepage entry while retaining the Phase A baseline. To roll back one topic, mark it `archived` and redeploy with approval. There is no migration to reverse.

## Storefront restoration before production

The storefront revision used for Phase A predated the full catalogue and services restoration on the main line. It omitted the comparison and task/format controls, served the repetitive-task link without the existing six-package quote destination, and reintroduced the removed homepage GitHub link. The corrected Phase B candidate restores those features from storefront commit `970094e45605edde186996b4308555ea01bb9854` and preserves the Phase A server-rendered product metadata and Phase B solution architecture.

The restored build includes the six existing service offers, their starting prices and detail URLs, the local quote brief form, and previously published sample routes. The homepage links **The task you keep repeating** to the quote form and restores the **Run school finances** filter with six matching products. Product comparison again supports three selections, details, features, price and clearing selections. Product view analytics uses the existing event endpoint and optional analytics configuration. Checkout and download handlers, catalogue rows and payment configuration were left in place.

The public GitHub profile link and former support mailbox were removed from the built storefront. The official email is `bgmsolutionsdigital@gmail.com` in storefront contact links and the purchase-email fallback. Vercel Production had no support-email override, so no documented environment change was needed. The corrected build produced 20 top-level public files plus seven generated service pages, and its sitemap lists 73 canonical URLs. All 136 automated tests passed during restoration. The [corrected Preview](https://bgm-digital-solutions-h1vx7bot7-babatunde1.vercel.app/) verified the six packages, quote brief, comparison, six-product filter, current email, GitHub removal, eight mockups, sitemap and exact catalogue parity. Checkout stayed disabled in Preview.

## Production release

With owner approval, the corrected source was staged using Production settings without assigning the live domain. All 39 public catalogue records matched the Phase A snapshot and checkout was enabled for each at its existing price. The staged homepage, comparison and six-product filter, quote form, official contact links, eight mockups, service samples, product canonicals and offer prices passed. Vercel then promoted [deployment `dpl_6NM2h8CvByJbmcvcpcA3yxt5SZkU`](https://vercel.com/babatunde1/bgm-digital-solutions/6NM2h8CvByJbmcvcpcA3yxt5SZkU) to the custom domain.

The same checks passed on the public domain. A separate live crawl verified the canonical HTML of all 23 solution routes and six service detail pages. The sitemap returned 73 unique canonical URLs. Purchase confirmation remains `noindex,nofollow`. No live payment, database migration, project environment change or Git push occurred. The immediate Vercel rollback target is `dpl_7dB8a3HV2S6WPwXDkKXM6eourST1`, which predates these storefront restorations.
