# BGM SEO Engine — Phase H

## Scope

Phase H adds a bounded, read-only website audit, a weekly report workflow, and a local issue register inside the existing administrator-authenticated Growth Intelligence dashboard. It does not change product records, public URLs, payment processing, file delivery, customer records, or production deployment settings.

## Automated audit

Run manually:

```sh
npm run seo:audit -- --base-url=https://www.bgmsolutions.site
```

The script writes `seo-health-report.json` and `seo-health-report.md` in the current directory. To compare against a previous JSON report and identify new/open/resolved issue IDs:

```sh
npm run seo:audit -- --base-url=https://www.bgmsolutions.site --previous=prior-report.json
```

The public crawl reads the sitemap, robots.txt, up to 100 sitemap pages, and up to 120 same-origin links (four sitemap pages at a time). Each request has a nine-second timeout. It checks metadata, canonicals, basic JSON-LD syntax and required fields, page accessibility, redirects, image alternative text, product image availability, product-to-sitemap coverage, solution-page product links, and HTTP response latency. The weekly report compares the published catalogue product ID set and lists solution-page HTTP response times against the prior report. Search Console performance is explicitly marked unavailable until verified data is connected. Prior issues are marked resolved only when the sitemap, catalogue, and all capped page/link checks completed; incomplete runs carry unverified issues forward. The weekly GitHub Actions workflow downloads the last retained report, compares it, and saves JSON and Markdown artifacts for 30 days. The first run cannot show resolved issues because there is no prior report.

The crawl performs no checkout POST, Paystack call, database write, protected download, email, or content publication. It does not measure Core Web Vitals or fully validate JSON-LD against every Schema.org rule. Search Console metrics and Analytics query access are marked unavailable until a verified data export or authorized read-only integration is supplied. Reports contain public URLs and audit evidence, not customer or secret values.

## Issue register and commercial configuration

After signing in to Growth Intelligence, upload the downloaded JSON report in the SEO issue register. The issue list and resolution decisions are stored in that browser’s local storage and can be exported as JSON. This avoids adding a table or altering the shared database. A browser-local register is not shared with other administrators or devices; retain its export when changing devices.

Growth Intelligence now displays boolean checkout configuration status for the authenticated administrator. It reports ready/missing indicators only; secret values are not returned. It is a configuration check, not a live transaction or secure-file access test. Public endpoint checks use safe GET/HEAD requests and expect checkout/download requests to be rejected without credentials.

## CI and scheduling

`.github/workflows/check.yml` runs syntax/configuration checks, the full Node test suite, and a production-asset build. A failing job reports failure and can be required by branch protection. Confirm GitHub branch protection and Vercel production deployment protections are configured to require this workflow before merge/deployment; workflow code cannot enforce those repository-level settings by itself.

`.github/workflows/seo-health.yml` runs weekly on Monday at 03:17 UTC and can also be manually dispatched from GitHub Actions. Scheduled workflows run only from the repository default branch. It uses GitHub-hosted Actions and public HTTP requests; no paid API, third-party crawl subscription, or new secret is required. GitHub Actions usage is subject to the repository’s current plan limits. The workflow uploads a 30-day artifact and never emails or publishes its report.

## Environment and database

No new environment variables, database migrations, tables, or row policies are required. The administrator view continues to use the existing Growth Intelligence feature flag and administrator secret. Configure Preview values separately from Production as described in the repository deployment guide; do not copy secrets into this report or source control.

## Preview deployment

1. Review the Phase H diff and run `npm run check`, `npm test`, and `npm run build`.
2. Deploy branch `preview-phase-h-git` to the existing Vercel Preview target using the repository’s current Preview workflow. Do not select Production.
3. Verify `/growth-intelligence.html` with the existing Preview admin access and upload a locally generated or GitHub artifact report.
4. Confirm the existing checkout and download integration suites pass in CI; do not run a real charge or fetch protected customer files.
5. Merge or deploy only after review and explicit approval.

## Rollback

Revert the Phase H commit or return the Preview deployment alias to the preceding Phase G deployment. Remove the weekly workflow file to stop scheduled audits. Browser-local issue data is not changed by rollback; users can export it before clearing browser data. There is no database rollback.

## Known limits

- The crawler is intentionally capped and is not a complete web scanner.
- HTTP latency is not a Core Web Vitals measurement; use field/lab tooling for LCP, INP, and CLS.
- Search Console indexing and traffic changes need verified Search Console exports or API access.
- Product image presence is checked against the repository’s existing share-image map, not private product delivery files.
- Store/Paystack configuration is visible only to an authorized administrator and is not evaluated by the public scheduled workflow.
- Branch protection and Vercel deployment gates must be enabled in the external project settings.
