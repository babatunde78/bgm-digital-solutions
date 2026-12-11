'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { compareReports, parsePage } = require('../lib/seo-monitor');
const { run } = require('../scripts/seo-monitor');
const { sharingImages } = require('../lib/seo');

test('page audit detects absent metadata, conflicting canonicals, missing alt text, and malformed JSON-LD', () => {
  const page = parsePage('https://example.test/product', '<title>Product</title><meta name="description" content="Useful"><link rel="canonical" href="/other"><img src="/x"><script type="application/ld+json">{bad}</script>');
  assert.deepEqual(page.findings.map(item => item.type), ['conflicting-canonical', 'missing-image-alt', 'invalid-structured-data']);
});

test('report comparison labels recurring, new, and resolved issues without duplicate IDs', () => {
  const result = compareReports({ generatedAt: '2026-12-11T00:00:00Z', comparisonComplete: true, issues: [{ id: 'same' }, { id: 'same', evidence: 'duplicate' }, { id: 'new' }], publishedProductIds: ['a', 'b'], pages: [{ url: '/solutions/x', landingPage: true, responseMs: 140 }] }, { issues: [{ id: 'same' }, { id: 'fixed', evidence: 'old' }], publishedProductIds: ['a', 'c'], pages: [{ url: '/solutions/x', responseMs: 110 }] });
  assert.deepEqual(result.issues.map(item => item.status), ['open', 'new']);
  assert.deepEqual(result.resolved.map(item => item.id), ['fixed']);
  assert.equal(result.resolved[0].lastVerifiedAt, '2026-12-11T00:00:00Z');
  assert.deepEqual(result.catalogueChanges, { added: ['b'], removed: ['c'] });
  assert.equal(result.landingPagePerformance[0].changeMs, 30);
});

test('incomplete audit leaves absent prior findings unverified', () => {
  const report = compareReports({ generatedAt: '2026-12-11T00:00:00Z', comparisonComplete: false, issues: [], publishedProductIds: [], pages: [] }, { issues: [{ id: 'previous' }] });
  assert.equal(report.issues[0].status, 'not-verified');
  assert.deepEqual(report.resolved, []);
  assert.equal(report.catalogueChanges, null);
});

test('unexpected indexing restriction is detected only from the page robots directive', () => {
  const page = parsePage('https://example.test/', '<title>x</title><meta name="description" content="x"><link rel="canonical" href="https://example.test/"><meta name="robots" content="noindex">');
  assert.ok(page.findings.some(item => item.type === 'indexing-restriction'));
});

test('read-only site crawl checks public routes and rejects unsafe payment and download methods', async t => {
  const methods = [];
  const server = http.createServer((req, res) => {
    methods.push(`${req.method} ${req.url}`);
    if (req.url === '/sitemap.xml') { res.setHeader('Content-Type', 'application/xml'); return res.end('<urlset><url><loc>http://127.0.0.1:' + server.address().port + '/</loc></url><url><loc>http://127.0.0.1:' + server.address().port + '/product.html?id=smartquote-offline</loc></url></urlset>'); }
    if (req.url === '/robots.txt') return res.end('User-agent: *\nAllow: /\nSitemap: /sitemap.xml');
    if (req.url === '/api/catalog') { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify({ products: [{ id: 'smartquote-offline' }] })); }
    if (req.url === '/api/store-status') return res.end('{}');
    if (req.url.startsWith('/assets/')) { res.statusCode = req.method === 'HEAD' ? 200 : 404; return res.end(); }
    if (req.url === '/api/initialize-payment') { res.statusCode = 405; return res.end(); }
    if (req.url === '/api/download') { res.statusCode = 401; return res.end(); }
    if (req.url === '/' || req.url.startsWith('/product.html')) {
      res.setHeader('Content-Type', 'text/html');
      const url = new URL(req.url, `http://127.0.0.1:${server.address().port}`);
      const title = url.pathname === '/' ? 'Home' : 'Product';
      const schema = url.pathname === '/' ? '' : '<script type="application/ld+json">{"@type":"Product","name":"SmartQuote","description":"Verified product"}</script>';
      return res.end(`<title>${title}</title><meta name="description" content="${title}"><link rel="canonical" href="${url.href}"><a href="/product.html?id=smartquote-offline">Product</a>${schema}`);
    }
    res.statusCode = 404; res.end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const report = await run(`http://127.0.0.1:${server.address().port}`);
  assert.equal(report.summary.pagesChecked, 2);
  assert.equal(report.summary.publishedProducts, 1);
  assert.equal(report.comparisonComplete, true);
  assert.equal(report.issues.length, 0);
  assert.ok(methods.every(method => !method.startsWith('POST ')));
  assert.ok(methods.includes('GET /api/download'));
  assert.ok(sharingImages.has('smartquote-offline'));
});
