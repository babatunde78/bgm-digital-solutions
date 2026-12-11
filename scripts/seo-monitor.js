'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { parsePage, compareReports } = require('../lib/seo-monitor');
const { sharingImages } = require('../lib/seo');

const timeoutMs = 9000;
const maxPages = 100;
const maxInternalLinks = 120;
const now = () => new Date().toISOString();

async function request(url, method = 'GET') {
  const start = Date.now();
  let current = new URL(url);
  const visited = new Set();
  let redirects = 0;
  while (true) {
    if (visited.has(current.href)) return { status: 0, finalUrl: current.href, chain: redirects, loop: true, ms: Date.now() - start };
    visited.add(current.href);
    const response = await fetch(current, { method, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs), headers: { 'User-Agent': 'BGM-Health-Audit/1.0 (+https://www.bgmsolutions.site/)' } });
    if (![301, 302, 303, 307, 308].includes(response.status)) return { response, status: response.status, finalUrl: current.href, chain: redirects, loop: false, ms: Date.now() - start };
    const location = response.headers.get('location');
    if (!location || redirects === 5) return { response, status: response.status, finalUrl: current.href, chain: redirects + 1, loop: !location, ms: Date.now() - start };
    current = new URL(location, current);
    if (current.origin !== new URL(url).origin) return { response, status: response.status, finalUrl: current.href, chain: redirects + 1, loop: false, ms: Date.now() - start };
    redirects++;
  }
}

function finding(type, url, severity, evidence, recommendation) {
  return { id: `${type}:${url}`, type, url, severity, detectedAt: now(), evidence, recommendation };
}

async function mapLimit(items, limit, action) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await action(items[index]);
    }
  }));
  return results;
}

async function run(baseUrl) {
  const base = new URL(baseUrl);
  if (!['https:', 'http:'].includes(base.protocol) || base.username || base.password || base.search || base.hash) throw new TypeError('SEO_MONITOR_BASE_URL must be a public site origin or base path.');
  const issues = [];
  const pages = [];
  let sitemapValid = false;
  let catalogueValid = false;
  const sitemapUrl = new URL('/sitemap.xml', base);
  const sitemap = await request(sitemapUrl.href);
  if (!sitemap.response || sitemap.status !== 200) issues.push(finding('sitemap-unavailable', sitemapUrl.href, 'critical', `Sitemap returned HTTP ${sitemap.status}.`, 'Restore the public XML sitemap endpoint.'));
  else {
    const xml = await sitemap.response.text();
    const locations = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(match => match[1].trim());
    if (!/<urlset\b/i.test(xml) || !locations.length) issues.push(finding('sitemap-invalid', sitemapUrl.href, 'high', 'Sitemap has no valid URL entries or urlset root.', 'Return a valid XML sitemap with canonical public URLs.'));
    sitemapValid = /<urlset\b/i.test(xml) && locations.length > 0;
    if (new Set(locations).size !== locations.length) issues.push(finding('sitemap-duplicates', sitemapUrl.href, 'medium', 'The sitemap contains duplicate URLs.', 'Remove duplicate sitemap entries.'));
    if (locations.length > maxPages) issues.push(finding('crawl-limit', sitemapUrl.href, 'low', `${locations.length} URLs found; only the first ${maxPages} were checked.`, 'Review the crawl cap if the public catalogue has grown.'));
    for (const value of [...new Set(locations)].slice(0, maxPages)) {
      try {
        const url = new URL(value);
        if (url.origin !== base.origin) { sitemapValid = false; issues.push(finding('sitemap-external-url', sitemapUrl.href, 'high', `External URL listed: ${url.href}`, 'Keep only canonical URLs from this site in the sitemap.')); continue; }
        pages.push(url);
      } catch { sitemapValid = false; issues.push(finding('sitemap-invalid-url', sitemapUrl.href, 'high', `Invalid sitemap URL: ${value}`, 'Correct or remove the malformed sitemap URL.')); }
    }
  }

  const robotsUrl = new URL('/robots.txt', base);
  const robots = await request(robotsUrl.href);
  if (!robots.response || robots.status !== 200) issues.push(finding('robots-unavailable', robotsUrl.href, 'medium', `robots.txt returned HTTP ${robots.status}.`, 'Confirm robots.txt is publicly available.'));
  else {
    const robotsText = await robots.response.text();
    if (!robotsText.includes('/sitemap.xml')) issues.push(finding('robots-sitemap-missing', robotsUrl.href, 'low', 'robots.txt does not reference the sitemap.', 'Add the public sitemap URL to robots.txt.'));
    if (/^\s*disallow:\s*\/\s*$/im.test(robotsText)) issues.push(finding('robots-sitewide-block', robotsUrl.href, 'critical', 'robots.txt contains a sitewide Disallow: / rule.', 'Confirm this restriction is intentional; remove it if public pages should be crawled.'));
  }

  const pageResults = await mapLimit(pages, 4, async url => {
    try {
      const result = await request(url.href);
      if (!result.response || result.status < 200 || result.status >= 400) {
        if (result.loop) issues.push(finding('redirect-loop', url.href, 'critical', 'Sitemap page entered a redirect loop.', 'Correct the redirect configuration.'));
        issues.push(finding('sitemap-url-error', url.href, result.status === 0 ? 'high' : 'critical', `Sitemap page returned HTTP ${result.status}.`, 'Restore the canonical public page or remove it from the sitemap.'));
        return;
      }
      if (result.chain > 0) issues.push(finding('redirect-chain', url.href, result.chain > 1 ? 'medium' : 'low', `Page required ${result.chain} redirects before responding.`, 'Update sitemap and internal links to point directly to the final URL.'));
      if (result.ms > 5000) issues.push(finding('slow-response', url.href, 'low', `Page response took ${result.ms} ms (HTTP timing only; not Core Web Vitals).`, 'Inspect hosting and page response performance.'));
      if (!result.response.headers.get('content-type')?.includes('text/html')) return;
      const html = await result.response.text();
      const parsed = parsePage(url.href, html, Object.fromEntries(result.response.headers));
      issues.push(...parsed.findings);
      if (url.pathname.startsWith('/solutions') && !/href=["'][^"']*product\.html\?id=/i.test(html)) issues.push(finding('landing-without-product', url.href, 'medium', 'Published solution page has no link to a product detail page.', 'Add links to relevant, published catalogue products or remove the page from the public sitemap.'));
      return { url: url.href, title: parsed.title, description: parsed.description, responseMs: result.ms, landingPage: url.pathname.startsWith('/solutions'), html };
    } catch (error) {
      issues.push(finding('page-fetch-failed', url.href, 'high', error.name === 'TimeoutError' ? 'Request exceeded the 9-second timeout.' : 'Page request failed.', 'Check whether this public page is reachable.'));
    }
  });

  const byTitle = new Map(), byDescription = new Map();
  for (const page of pageResults.filter(Boolean)) {
    for (const [value, map, type] of [[page.title, byTitle, 'duplicate-title'], [page.description, byDescription, 'duplicate-description']]) {
      if (!value) continue;
      const entries = map.get(value) || [];
      entries.push(page.url); map.set(value, entries);
      if (entries.length === 2) issues.push(finding(type, page.url, 'medium', `The same ${type === 'duplicate-title' ? 'title' : 'description'} appears on ${entries.join(' and ')}.`, 'Write unique, page-specific metadata.'));
    }
  }

  const pageUrlSet = new Set(pages.map(url => url.href));
  const links = new Set();
  for (const page of pageResults.filter(Boolean)) {
    for (const match of page.html.matchAll(/<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)) {
      try {
        const link = new URL(match[1], page.url);
        link.hash = '';
        if (link.origin === base.origin && ['http:', 'https:'].includes(link.protocol)) links.add(link.href);
      } catch { /* Ignore malformed links; crawled page parsing should not fail the report. */ }
    }
  }
  const linksToCheck = [...links].filter(href => !pageUrlSet.has(href)).slice(0, maxInternalLinks);
  await mapLimit(linksToCheck, 4, async href => {
    try {
      const result = await request(href, 'HEAD');
      if (!result.response || result.status >= 400) issues.push(finding('broken-internal-link', href, result.status === 0 ? 'medium' : 'high', `Internal link returned HTTP ${result.status}.`, 'Update or remove the broken internal link.'));
      if (result.loop) issues.push(finding('redirect-loop', href, 'high', 'Internal link entered a redirect loop.', 'Correct the redirect configuration.'));
      if (result.chain > 1) issues.push(finding('redirect-chain', href, 'low', `Internal link requires ${result.chain} redirects.`, 'Update the link to the final destination.'));
    } catch { issues.push(finding('broken-internal-link', href, 'medium', 'Internal link could not be reached.', 'Check the internal destination.')); }
  });
  if (links.size > maxInternalLinks) issues.push(finding('link-check-limit', base.origin, 'low', `${links.size} internal links found; only ${maxInternalLinks} checked.`, 'Review the audit link-check cap if needed.'));

  const catalogueUrl = new URL('/api/catalog', base);
  const catalogue = await request(catalogueUrl.href);
  let products = [];
  if (!catalogue.response || catalogue.status !== 200) issues.push(finding('catalog-unavailable', catalogueUrl.href, 'critical', `Public catalogue returned HTTP ${catalogue.status}.`, 'Restore public catalogue availability.'));
  else {
    try {
      const data = await catalogue.response.json();
      products = data.products || [];
      catalogueValid = Array.isArray(data.products);
    }
    catch { issues.push(finding('catalog-invalid', catalogueUrl.href, 'high', 'Catalogue response was not valid JSON.', 'Check the catalogue API response format.')); }
    for (const product of products) {
      const productUrl = new URL(`/product.html?id=${encodeURIComponent(product.id)}`, base).href;
      if (!pages.some(url => url.href === productUrl)) issues.push(finding('product-not-in-sitemap', productUrl, 'medium', `Published catalogue product ${product.id} has no matching sitemap URL.`, 'Confirm the product is publicly accessible and represented in the sitemap.'));
      const imagePath = sharingImages.get(product.id);
      if (!imagePath) issues.push(finding('product-image-missing', productUrl, 'low', `No product sharing image is configured for ${product.id}.`, 'Confirm an existing product image is available before adding one.'));
      else {
        const image = await request(new URL(imagePath, base).href, 'HEAD');
        if (!image.response || image.status !== 200) issues.push(finding('product-image-unavailable', new URL(imagePath, base).href, 'medium', `Product image returned HTTP ${image.status}.`, 'Restore the configured public product image.'));
      }
    }
  }

  for (const [route, label] of [['/api/initialize-payment', 'Checkout initialization'], ['/api/download', 'Secure download']]) {
    try {
      const result = await request(new URL(route, base).href, 'GET');
      if (!result.response || ![401, 405].includes(result.status)) issues.push(finding(`${label.toLowerCase().replaceAll(' ', '-')}-route`, new URL(route, base).href, 'high', `${label} route returned HTTP ${result.status}; GET should be rejected without performing an action.`, 'Verify the endpoint is deployed and remains protected.'));
    } catch { issues.push(finding(`${label.toLowerCase().replaceAll(' ', '-')}-route`, new URL(route, base).href, 'high', `${label} endpoint did not respond to a safe GET.`, 'Verify endpoint availability.')); }
  }

  let serverStatus = 'unavailable';
  try { const status = await request(new URL('/api/store-status', base).href); if (status.status === 200) serverStatus = 'available'; } catch { /* Status endpoint is a safe GET. */ }
  const deduplicatedIssues = [...new Map(issues.map(issue => [issue.id, issue])).values()];
  const successfulPages = pageResults.filter(Boolean);
  const report = { generatedAt: now(), baseUrl: base.origin, comparisonComplete: sitemapValid && catalogueValid && successfulPages.length === pages.length && links.size <= maxInternalLinks, summary: { pagesChecked: successfulPages.length, internalLinksChecked: Math.min(links.size, maxInternalLinks), publishedProducts: products.length, totalIssues: deduplicatedIssues.length, criticalIssues: deduplicatedIssues.filter(issue => issue.severity === 'critical').length }, publishedProductIds: products.map(product => product.id), pages: successfulPages.map(({ url, title, responseMs, landingPage }) => ({ url, title, responseMs, landingPage })), integrations: { catalogue: catalogueValid ? 'available' : 'unavailable', storeStatus: serverStatus, searchConsole: 'unavailable: import a verified Search Console CSV for metrics', analyticsReadAccess: 'unavailable: no read-only reporting credential configured' }, performance: { measure: 'HTTP response time', coreWebVitals: 'not measured' }, issues: deduplicatedIssues };
  return report;
}

function renderMarkdown(report) {
  const catalogueChangeText = report.catalogueChanges
    ? `added ${report.catalogueChanges.added.length}, removed ${report.catalogueChanges.removed.length}`
    : 'unavailable until a prior complete comparison exists';
  const landingPages = report.landingPagePerformance.length
    ? report.landingPagePerformance.map(page => `- ${page.url}: ${page.responseMs} ms${page.changeMs === null ? '' : ` (${page.changeMs >= 0 ? '+' : ''}${page.changeMs} ms from prior report)`}`)
    : ['No solution landing pages were present in the crawled sitemap.'];
  const findings = report.issues.length
    ? report.issues.map(issue => `- **${issue.severity.toUpperCase()} · ${issue.status || 'new'} · ${issue.type}** — ${issue.url}\n  Evidence: ${issue.evidence}\n  Action: ${issue.recommendation}`)
    : ['No findings in the checks that ran.'];
  const unverified = report.issues.filter(issue => issue.status === 'not-verified').length;
  return [
    '# Weekly BGM SEO and Website Health Report', '',
    `Generated: ${report.generatedAt}`, `Site: ${report.baseUrl}`, '',
    `Pages checked: ${report.summary.pagesChecked} · Internal links checked: ${report.summary.internalLinksChecked} · Published catalogue products: ${report.summary.publishedProducts}`,
    `Findings: ${report.summary.totalIssues} · Critical: ${report.summary.criticalIssues}`,
    '', `Search performance: ${report.integrations.searchConsole}`,
    `Analytics read access: ${report.integrations.analyticsReadAccess}`,
    `HTTP performance (not Core Web Vitals): ${report.performance.measure}; Core Web Vitals ${report.performance.coreWebVitals}.`,
    `Published catalogue product changes: ${catalogueChangeText}.`, '',
    '## Solution-page HTTP response times', '', ...landingPages, '',
    '## Findings', '', ...findings, '',
    report.resolved === null ? 'Resolved findings: comparison unavailable; rerun with --previous=<prior-report.json> to compare.' : `Resolved since prior report: ${report.resolved.length}`,
    `Prior issues not verified in this run: ${unverified}.`, ''
  ].join('\n');
}

async function main() {
  const args = process.argv.slice(2);
  const baseUrl = args.find(value => value.startsWith('--base-url='))?.slice('--base-url='.length) || process.env.SEO_MONITOR_BASE_URL;
  if (!baseUrl) throw new Error('Set SEO_MONITOR_BASE_URL or pass --base-url=https://example.com.');
  const report = await run(baseUrl);
  const previousFile = args.find(value => value.startsWith('--previous='))?.slice('--previous='.length);
  const finalReport = previousFile ? compareReports(report, JSON.parse(await fs.readFile(previousFile, 'utf8'))) : { ...report, issues: report.issues.map(issue => ({ ...issue, status: 'new' })), resolved: null, catalogueChanges: null, landingPagePerformance: report.pages.filter(page => page.landingPage).map(page => ({ ...page, previousResponseMs: null, changeMs: null })) };
  const out = path.resolve(args.find(value => value.startsWith('--output='))?.slice('--output='.length) || 'seo-health-report.json');
  await fs.writeFile(out, JSON.stringify(finalReport, null, 2) + '\n');
  const markdown = path.resolve(args.find(value => value.startsWith('--markdown='))?.slice('--markdown='.length) || out.replace(/\.json$/i, '.md'));
  await fs.writeFile(markdown, renderMarkdown(finalReport));
  console.log(`SEO monitor: ${finalReport.summary.pagesChecked} pages, ${finalReport.summary.totalIssues} findings. Reports: ${out}, ${markdown}`);
  if (finalReport.summary.criticalIssues) process.exitCode = 1;
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { run };
