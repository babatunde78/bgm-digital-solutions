'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const { packages } = require('../config/service-offerings.json');
const { generate } = require('../scripts/service-pages');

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
  window.eval(fs.readFileSync('services.js', 'utf8'));
  const form = window.document.querySelector('#quote-form');
  assert.equal(form.elements.service.value, 'accounting-workflows');
  assert.equal(form.checkValidity(), false);

  Object.assign(form.elements.name, { value: 'Test Buyer' });
  Object.assign(form.elements.business, { value: 'Demo Shop' });
  Object.assign(form.elements.email, { value: 'buyer@example.test' });
  Object.assign(form.elements.country, { value: 'Nigeria' });
  Object.assign(form.elements.industry, { value: 'Retail' });
  Object.assign(form.elements.problem, { value: 'Repeated reconciliation' });
  Object.assign(form.elements.result, { value: 'Clear monthly report' });
  form.elements.consent.checked = true;
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));

  assert.equal(window.document.querySelector('#quote-output').hidden, false);
  assert.ok(window.document.querySelector('#quote-brief').value.includes('Accounting Workflow Automation'));
  assert.match(window.document.querySelector('#quote-status').textContent, /on this device/);
  dom.window.close();
});
