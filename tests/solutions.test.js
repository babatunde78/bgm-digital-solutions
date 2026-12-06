'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { solutionPages, renderSolutionPage } = require('../lib/solutions');
const { renderSitemap } = require('../lib/seo');

const product = (id, status = 'live') => ({
  id, status, name: 'Catalogue <workbook>', short: 'Published summary',
  features: ['Official feature'], price: '₦15,000.00', paymentEnabled: true
});
const school = product('school-fee-reconciliation');
const payroll = product('nigeria-small-employer-payroll', 'draft');
const base = 'https://www.bgmsolutions.site';

test('published solutions follow the catalogue, omit empty groups, and keep product URLs unchanged', () => {
  const pages = solutionPages([school, payroll]);
  assert.ok(pages.has('/solutions/education/school-fees-management'));
  assert.ok(pages.has('/solutions/education'));
  assert.ok(pages.has('/solutions'));
  assert.ok(!pages.has('/solutions/business-operations/payroll-and-payslips'));
  assert.ok(!pages.has('/solutions/inventory-and-retail'));
  const route = '/solutions/education/school-fees-management';
  const doc = new JSDOM(renderSolutionPage(pages.get(route))).window.document;
  assert.equal(doc.querySelector('link[rel=canonical]').href, base + route);
  assert.equal(doc.querySelector('main h1').textContent, 'School fees management');
  const link = doc.querySelector('main a[href="/product.html?id=school-fee-reconciliation"]');
  assert.ok(link);
  assert.match(doc.querySelector('main').textContent, /Catalogue <workbook>/);
  assert.match(doc.querySelector('main').textContent, /Official feature/);
  assert.match(doc.querySelector('main').textContent, /15,000/);
  const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
  const crumb = graph.find(item => item['@type'] === 'BreadcrumbList');
  const pageSchema = graph.find(item => item['@type'] === 'WebPage');
  assert.equal(pageSchema.url, base + route);
  assert.equal(pageSchema.publisher['@id'], base + '/#organization');
  assert.deepEqual(crumb.itemListElement.map(item => item.item), [base + '/', base + '/solutions', base + '/solutions/education', base + route]);
  assert.ok(!doc.querySelector('form'));
});

test('sitemap adds only available canonical solutions and never includes a draft catalogue entry', () => {
  const products = [school, payroll];
  const sitemap = new JSDOM(renderSitemap(products, [...solutionPages(products).values()]), { contentType: 'text/xml' }).window.document;
  const urls = [...sitemap.querySelectorAll('loc')].map(item => item.textContent);
  assert.equal(new Set(urls).size, urls.length);
  assert.ok(urls.includes(base + '/solutions/education/school-fees-management'));
  assert.ok(urls.includes(base + '/product.html?id=school-fee-reconciliation'));
  assert.ok(!urls.includes(base + '/product.html?id=nigeria-small-employer-payroll'));
  assert.ok(!urls.includes(base + '/solutions/business-operations/payroll-and-payslips'));
  assert.ok(urls.includes(base + '/services/payroll-payslip-automation.html'));
});

test('preview solutions are noindex, while draft and archived solutions have no page', () => {
  const taxonomy = [{ slug: 'example', title: 'Example', description: 'Overview', topics: [
    { slug: 'draft', title: 'A draft', description: 'Draft text', products: [school.id], state: 'draft' },
    { slug: 'preview', title: 'A preview', description: 'Preview text', products: [school.id], state: 'preview' },
    { slug: 'archived', title: 'An old page', description: 'Old text', products: [school.id], state: 'archived' }
  ] }];
  assert.equal(solutionPages([school], { taxonomy }).size, 0);
  const preview = solutionPages([school], { taxonomy, preview: true });
  assert.ok(!preview.has('/solutions/example/archived'));
  assert.ok(!preview.has('/solutions/example/draft'));
  const doc = new JSDOM(renderSolutionPage(preview.get('/solutions/example/preview'))).window.document;
  assert.equal(doc.querySelector('meta[name=robots]').content, 'noindex,nofollow');
  assert.ok(!renderSitemap([school], [...preview.values()]).includes('/solutions'));
});
