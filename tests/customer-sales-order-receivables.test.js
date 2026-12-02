'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');

test('Customer Sales Order Receivables shows its mockup and dated USD reference', () => {
  const id = 'interactive-customer-sales-order-receivables';
  const product = {
    id,
    name: 'Interactive Customer, Sales Order and Receivables Management System in Excel',
    category: 'Business Software',
    short: 'Linked customer-to-cash workbook.',
    description: 'Linked customer-to-cash workbook.',
    features: ['Customer IDs', 'Receivables review'],
    price: 'NGN 20,000.00',
    amounts: { NGN: 2000000 },
    paymentEnabled: true,
    status: 'live'
  };
  const dom = new JSDOM(fs.readFileSync('product.html', 'utf8'), {
    url: `https://store.example/product.html?id=${id}`,
    runScripts: 'outside-only'
  });
  dom.window.PRODUCTS = [product];
  dom.window.eval(fs.readFileSync('app.js', 'utf8'));
  const image = dom.window.document.querySelector('#product-detail .detail-visual .cover img');
  assert.equal(image.getAttribute('src'), 'assets/interactive-customer-sales-order-receivables-v1.jpg');
  assert.equal(image.getAttribute('width'), '1456');
  assert.equal(image.getAttribute('height'), '1024');
  assert.ok(dom.window.document.querySelector('#product-detail').textContent.includes('US$14.45'));
  const bytes = fs.readFileSync('assets/interactive-customer-sales-order-receivables-v1.jpg');
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  assert.ok(bytes.length < 400000);
  dom.window.close();
});

test('Customer Sales Order Receivables has a private draft definition at NGN 20,000', () => {
  const product = require('../lib/product-import.json').find(item => item.id === 'interactive-customer-sales-order-receivables');
  assert.equal(product.amounts.NGN, 2000000);
  assert.equal(product.status, 'draft');
  assert.equal(product.delivery_ready, false);
  assert.deepEqual(product.blob_pathnames, ['interactive-customer-sales-order-receivables/v1.0.0/interactive-customer-sales-order-receivables-v1.0.0-customer.zip']);
});