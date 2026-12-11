'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const { packages } = require('../config/service-offerings.json');
const { generate } = require('../scripts/service-pages');

test('customer-facing storefront and service pages use the official support address and omit the removed GitHub profile', () => {
  const pages = ['index.html', 'product.html', 'support.html', 'payment-success.html', 'campus-bursary.html', 'products.js']
    .map(file => fs.readFileSync(file, 'utf8'));
  pages.push(...generate().values());
  for (const page of pages) {
    assert.match(page, /bgmsolutionsdigital@gmail\.com/i);
    assert.doesNotMatch(page, /badmurs0@gmail\.com|github\.com\/babatunde78/i);
  }
});

test('task shortcut opens a local quote form with all six services', () => {
  assert.equal(packages.length, 6);
  assert.ok(fs.readFileSync('index.html', 'utf8').includes('href="/services.html#quote"'));
  const hub = generate().get('services.html');
  assert.ok(hub.includes('<form id="quote-form"'));
  for (const item of packages) assert.ok(hub.includes(`value="${item.id}"`));

  const dom = new JSDOM(hub, {
    url: 'https://example.test/services.html?service=accounting-workflows#quote',
    runScripts: 'outside-only'
  });
  const { window } = dom;
  const events = [];
  window.fetch = async (url, options) => events.push(JSON.parse(options.body));
  window.eval(fs.readFileSync('services.js', 'utf8'));
  const form = window.document.querySelector('#quote-form');
  assert.equal(form.elements.service.value, 'accounting-workflows');
  assert.equal(form.checkValidity(), false);

  Object.assign(form.elements.name, { value: 'Test Buyer' });
  Object.assign(form.elements.business, { value: 'Demo Shop' });
  Object.assign(form.elements.email, { value: 'buyer@example.test' });
  Object.assign(form.elements.country, { value: 'Nigeria' });
  Object.assign(form.elements.industry, { value: 'Retail' });
  Object.assign(form.elements.businessType, { value: 'Small business' });
  Object.assign(form.elements.productInterest, { value: 'Client Pack Assembler' });
  Object.assign(form.elements.customization, { value: 'Use our invoice template' });
  form.elements.contactMethod.value = 'whatsapp';
  Object.assign(form.elements.problem, { value: 'Repeated reconciliation' });
  Object.assign(form.elements.result, { value: 'Clear monthly report' });
  form.elements.consent.checked = true;
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));

  assert.equal(window.document.querySelector('#quote-output').hidden, false);
  assert.ok(window.document.querySelector('#quote-brief').value.includes('Accounting Workflow Automation'));
  assert.match(window.document.querySelector('#quote-brief').value, /Business type — Small business/);
  assert.match(window.document.querySelector('#quote-brief').value, /Product of interest — Client Pack Assembler/);
  assert.match(window.document.querySelector('#quote-brief').value, /Customization requirements — Use our invoice template/);
  assert.match(window.document.querySelector('#share-brief').href, /^https:\/\/wa\.me\/2349031921294\?text=/);
  assert.ok(decodeURIComponent(window.document.querySelector('#share-brief').href).includes('buyer@example.test'));
  assert.match(window.document.querySelector('#quote-status').textContent, /on this device/);
  window.document.querySelector('#share-brief').click();
  assert.deepEqual(events, [
    { event: 'service_enquiry_brief_prepared', serviceId: 'accounting-workflows' },
    { event: 'service_enquiry_contact_opened', serviceId: 'accounting-workflows', contactMethod: 'whatsapp' }
  ]);
  dom.window.close();
});


test('unapproved service prices stay hidden from public pages and remain labelled in drafts', () => {
  const { topics } = require('../config/service-offerings.json');
  const publicRoutes = generate();
  const draftRoutes = generate({ draft: true });
  const prices = new Map([
    ['excel-essentials', 'Draft from ₦45,000 / US$59'],
    ['advanced-excel', 'Draft from ₦125,000 / US$179'],
    ['invoice-pdf', 'Draft from ₦150,000 / US$199'],
    ['accounting-workflows', 'Draft from ₦250,000 / US$349'],
    ['desktop-software', 'Draft from ₦350,000 / US$499'],
    ['institutional', 'Draft from ₦500,000 / US$749']
  ]);
  const publicHub = publicRoutes.get('services.html');
  const draftHub = draftRoutes.get('services.html');
  assert.match(publicHub, /Price by quotation/);
  for (const price of prices.values()) assert.ok(draftHub.includes(price), price);
  for (const topic of topics) {
    const html = draftRoutes.get('services/' + topic.id + '.html');
    const expected = prices.get(topic.packageId);
    assert.ok(expected && html.includes(expected), topic.id);
  }
});

test('service pages use the shared BGM entity and identify their canonical page', () => {
  const { topics } = require('../config/service-offerings.json');
  const html = generate().get('services/' + topics[0].id + '.html');
  const doc = new JSDOM(html).window.document;
  const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
  const service = graph.find(item => item['@type'] === 'Service');
  const page = graph.find(item => item['@type'] === 'WebPage');
  assert.equal(service.provider['@id'], 'https://www.bgmsolutions.site/#organization');
  assert.equal(page.url, doc.querySelector('link[rel=canonical]').href);
  assert.equal(page.publisher['@id'], 'https://www.bgmsolutions.site/#organization');
});
