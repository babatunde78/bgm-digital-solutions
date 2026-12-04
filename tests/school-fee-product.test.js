'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

test('school system listing carries the approved NGN price and existing workbook path', () => {
  const product = require('../lib/product-import.json').find(row => row.id === 'school-fee-reconciliation');
  assert.ok(product);
  assert.equal(product.name, 'Interactive Secondary School Management and Fees System for Nigeria and Other African Schools');
  assert.deepEqual(product.amounts, { NGN: 5500000 });
  assert.equal(product.status, 'published');
  assert.equal(product.delivery_ready, true);
  assert.deepEqual(product.blob_pathnames, ['school-fee-reconciliation/v1.2.0/school-fee-reconciliation-v1.2.0-customer.zip']);
  assert.match(product.description, /US\$39\.72/);
  assert.match(product.description, /not a simultaneous multi-user/);
});

test('school product page links to the actual software dashboard screenshot and interactive preview', () => {
  const product = {
    id: 'school-fee-reconciliation', name: 'Schoolhouse', category: 'Business Software',
    short: 'Student and school-fee management.',
    description: 'Local browser app and Excel workbook.',
    features: ['Student and fee registers'], amounts: { NGN: 5500000 },
    price: 'NGN 55,000.00', paymentEnabled: true, status: 'live'
  };
  const dom = new JSDOM(fs.readFileSync('product.html', 'utf8'), {
    url: 'https://store.example/product.html?id=school-fee-reconciliation', runScripts: 'outside-only'
  });
  dom.window.PRODUCTS = [product];
  dom.window.eval(fs.readFileSync('app.js', 'utf8'));
  const detail = dom.window.document.querySelector('#product-detail');
  assert.equal(detail.querySelector('img').getAttribute('src'), 'assets/schoolhouse-dashboard-v1.3.0.png');
  assert.match(detail.querySelector('figcaption').textContent, /actual Schoolhouse software dashboard/i);
  assert.equal(detail.querySelector('.detail-price').textContent, 'NGN 55,000.00 / US$39.72 approximate equivalent (rate date 4 Dec 2026)');
  assert.equal(detail.querySelector('a[href="/schoolhouse/"]').textContent, 'Try the interactive software preview');
  dom.window.close();
});

test('public build copies the app shell and excludes private buyer downloads', () => {
  const source = fs.readFileSync('scripts/build.js', 'utf8');
  const appSource = fs.readFileSync('app.js', 'utf8');
  const app = fs.readFileSync('schoolhouse/index.html', 'utf8');
  assert.match(source, /schoolhouseFiles/);
  assert.match(appSource, /schoolhouse-dashboard-v1\.3\.0/);
  assert.match(app, /manifest\.webmanifest/);
  assert.doesNotMatch(app, /<script>[^<]/i);
  assert.doesNotMatch(source, /school-fee-reconciliation-v1\.2\.0-customer\.zip/);
});
