'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const { renderProductPage, renderSitemap, renderStaticPage } = require('../lib/seo');
const { topics } = require('../config/service-offerings.json');

const product = {
  id: 'ai-side-hustles', name: 'Guide <&>', short: 'A "practical" guide',
  description: 'Details </script><script>alert(1)</script>', category: 'Business Resources', features: ['First feature', 'Second feature'],
  price: '₦9,500.00', amounts: { NGN: 950000 }, paymentEnabled: true, status: 'live'
};
const shell = readFileSync('product.html', 'utf8');
const canonical = 'https://www.bgmsolutions.site/product.html?id=ai-side-hustles';

test('published product HTML has a single canonical, sharing tags and safe catalogue-backed structured data', () => {
  const doc = new JSDOM(renderProductPage(shell, product)).window.document;
  assert.equal(doc.title, 'Guide <&> | BGM Digital Solutions');
  assert.deepEqual([...doc.querySelectorAll('[rel=canonical]')].map(link => link.href), [canonical]);
  assert.equal(doc.querySelector('[property="og:image"]').content, 'https://www.bgmsolutions.site/assets/ai-side-hustles.jpg');
  assert.equal(doc.querySelector('main h1').textContent, product.name);
  const markup = doc.querySelector('[type="application/ld+json"]');
  assert.equal(markup.textContent.includes('</script>'), false);
  const [listing, breadcrumbs] = JSON.parse(markup.textContent)['@graph'];
  assert.equal(listing.description, product.description);
  assert.equal(listing.brand['@id'], 'https://www.bgmsolutions.site/#organization');
  assert.deepEqual(listing.additionalProperty.map(item => item.value), product.features);
  assert.equal(JSON.parse(markup.textContent)['@graph'][2]['@type'], 'FAQPage');
  assert.equal(JSON.parse(markup.textContent)['@graph'][3].publisher['@id'], 'https://www.bgmsolutions.site/#organization');
  assert.match(doc.querySelector('main').textContent, /First feature/);
  assert.equal(doc.querySelectorAll('main h1').length, 1);
  assert.ok(doc.querySelector('main details summary'));
  assert.deepEqual(listing.offers, [{ '@type': 'Offer', url: canonical, price: '9500.00', priceCurrency: 'NGN', availability: 'https://schema.org/InStock' }]);
  assert.equal(breadcrumbs.itemListElement[1].item, canonical);
});

test('disabled checkout does not advertise an offer and a missing product is noindex', () => {
  const disabled = new JSDOM(renderProductPage(shell, { ...product, paymentEnabled: false })).window.document;
  const [listing] = JSON.parse(disabled.querySelector('[type="application/ld+json"]').textContent)['@graph'];
  assert.equal(Object.hasOwn(listing, 'offers'), false);
  assert.match(disabled.querySelector('main').textContent, /not currently available for online checkout/i);
  const missing = new JSDOM(renderProductPage(shell, null)).window.document;
  assert.equal(missing.querySelector('[name=robots]').content, 'noindex');
});

test('sitemap deduplicates valid published routes and excludes drafts and invalid IDs', () => {
  const xml = new JSDOM(renderSitemap([product, product, { ...product, id: 'new-draft', status: 'draft' }, { ...product, id: 'id&private' }]), { contentType: 'text/xml' }).window.document;
  assert.deepEqual([...xml.querySelectorAll('loc')].map(loc => loc.textContent), [
    'https://www.bgmsolutions.site/', 'https://www.bgmsolutions.site/support.html',
    'https://www.bgmsolutions.site/campus-bursary.html', 'https://www.bgmsolutions.site/campus-documents.html',
    'https://www.bgmsolutions.site/international.html',
    'https://www.bgmsolutions.site/services.html',
    ...topics.map(topic => `https://www.bgmsolutions.site/services/${topic.id}.html`),
    canonical
  ]);
});

test('international customer guide has one canonical page and accurate market limitations', () => {
  const source = readFileSync('international.html', 'utf8');
  const page = new JSDOM(renderStaticPage(source, '/international.html')).window.document;
  assert.equal(page.querySelectorAll('h1').length, 1);
  assert.equal(page.title, 'International customers | BGM Digital Solutions');
  assert.deepEqual([...page.querySelectorAll('link[rel=canonical]')].map(link => link.href), ['https://www.bgmsolutions.site/international.html']);
  assert.match(page.querySelector('main').textContent, /NGN only/);
  assert.match(page.querySelector('main').textContent, /Some BGM workbooks and tools use Nigerian business terms/i);
  assert.match(page.querySelector('main').textContent, /Paystack account settings/i);
  assert.match(page.querySelector('main').textContent, /United States.*Canada.*United Kingdom/s);
  assert.ok(page.querySelector('a[href="/product.html?id=client-pack-assembler"]'));
  assert.ok(page.querySelector('a[href="/services.html#quote"]'));
  assert.equal(page.querySelectorAll('link[rel=alternate][hreflang]').length, 0);
});

test('static homepage retains metadata and identifies the business and website consistently', () => {
  const html = readFileSync('index.html', 'utf8');
  const before = new JSDOM(html).window.document;
  const after = new JSDOM(renderStaticPage(html, '/')).window.document;
  assert.equal(after.title, before.title);
  assert.equal(after.querySelector('[name=description]').content, before.querySelector('[name=description]').content);
  const graph = JSON.parse(after.querySelector('[type="application/ld+json"]').textContent)['@graph'];
  assert.deepEqual(graph.map(item => item['@type']), ['Organization', 'WebSite', 'WebPage']);
  assert.equal(graph[0].name, 'Business Growth & Management Digital Solutions');
  assert.equal(graph[0].alternateName, 'BGM Digital Solutions');
  assert.ok(graph[0].sameAs.includes('https://www.linkedin.com/in/babatunde-gbadamosi-b3aab0153/'));
  assert.equal(graph[2].publisher['@id'], 'https://www.bgmsolutions.site/#organization');
});

test('SEO endpoints preserve existing route semantics and return retryable errors during a catalogue outage', async t => {
  const catalog = require('../lib/catalog');
  t.mock.method(catalog, 'getPublicProducts', async id => {
    if (id === 'outage') throw new Error('Catalogue offline');
    return id === undefined || id === product.id ? [product] : [];
  });
  const catalogueEndpoint = require('../api/catalog');
  async function request(url, method = 'GET') {
    const headers = {};
    const res = {
      statusCode: 200, headers,
      setHeader(name, value) { headers[name] = value; },
      end(body) { this.body = body; },
      status(code) { this.statusCode = code; return this; },
      json(body) { this.body = body; }
    };
    await catalogueEndpoint({ method, url }, res);
    return res;
  }
  const page = await request('/api/catalog?__bgm_seo=product&id=ai-side-hustles&utm_source=example');
  assert.equal(page.statusCode, 200);
  assert.equal(new JSDOM(page.body).window.document.querySelector('[rel=canonical]').href, canonical);
  assert.deepEqual((await request('/api/catalog')).body, { products: [product] });
  assert.equal((await request('/product.html?id=ai-side-hustles', 'HEAD')).body, undefined);
  assert.equal((await request('/product.html', 'POST')).statusCode, 405);
  const unavailable = await request('/product.html?id=outage');
  assert.equal(unavailable.statusCode, 503);
  assert.equal(unavailable.headers['Retry-After'], '60');
  assert.equal(unavailable.body, shell);
  const xml = await request('/api/catalog?__bgm_seo=sitemap');
  assert.equal(xml.headers['Content-Type'], 'application/xml; charset=utf-8');
  assert.match(xml.body, /product\.html\?id=ai-side-hustles/);
  const privateWorkspace = await request('/api/catalog?__bgm_seo_content=1');
  assert.equal(privateWorkspace.statusCode, 503);
  assert.equal(privateWorkspace.body.code, 'seo_workspace_unavailable');
  catalog.getPublicProducts.mock.mockImplementation(async () => { throw new Error('Catalogue offline'); });
  const unavailableSitemap = await request('/sitemap.xml');
  assert.equal(unavailableSitemap.statusCode, 503);
  assert.equal(unavailableSitemap.body, undefined);
});
