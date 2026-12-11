'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { summarizeOrders, parseSearchConsoleCsv } = require('../lib/growth-intelligence');

test('paid live orders aggregate by currency and exclude revoked, pending and test records', () => {
  const rows = [
    { status: 'paid', environment: 'live', currency: 'NGN', amount: 125000, paid_at: '2026-12-03T00:00:00Z', product_id: 'a' },
    { status: 'paid', environment: 'live', currency: 'USD', amount: 3500, paid_at: '2026-12-04T00:00:00Z', product_id: 'b' },
    { status: 'paid', environment: 'live', currency: 'NGN', amount: 70000, paid_at: '2026-12-03T00:00:00Z', product_id: 'a', revoked_at: '2026-12-05T00:00:00Z' },
    { status: 'pending', environment: 'live', currency: 'NGN', amount: 50000, paid_at: null, product_id: 'a' },
    { status: 'paid', environment: 'test', currency: 'NGN', amount: 90000, paid_at: '2026-12-03T00:00:00Z', product_id: 'a' }
  ];
  assert.deepEqual(summarizeOrders(rows), [
    { currency: 'NGN', purchases: 1, grossMinor: 125000, byDay: { '2026-12-03': { purchases: 1, grossMinor: 125000 } }, byProduct: { a: { purchases: 1, grossMinor: 125000, byDay: { '2026-12-03': { purchases: 1, grossMinor: 125000 } } } } },
    { currency: 'USD', purchases: 1, grossMinor: 3500, byDay: { '2026-12-04': { purchases: 1, grossMinor: 3500 } }, byProduct: { b: { purchases: 1, grossMinor: 3500, byDay: { '2026-12-04': { purchases: 1, grossMinor: 3500 } } } } }
  ]);
});

test('Search Console CSV parses the downloaded Top queries format and quoted commas', () => {
  assert.deepEqual(parseSearchConsoleCsv('Top queries,Clicks,Impressions,CTR,Position\n"payroll, Nigeria",12,100,12%,4.2'), [
    { dimension: 'payroll, Nigeria', dimensionType: 'query', clicks: 12, impressions: 100, ctr: 12, position: 4.2 }
  ]);
});

test('Search Console CSV parses country exports and decimal CTR values', () => {
  assert.deepEqual(parseSearchConsoleCsv('Top countries,Clicks,Impressions,CTR,Position\nNigeria,12,100,0.12,4.2'), [
    { dimension: 'Nigeria', dimensionType: 'country', clicks: 12, impressions: 100, ctr: 12, position: 4.2 }
  ]);
});

test('Search Console CSV rejects invalid oversized and malformed files', () => {
  assert.throws(() => parseSearchConsoleCsv('hello,world'), /must contain/);
  assert.throws(() => parseSearchConsoleCsv('"unfinished,1'), /unfinished/);
  assert.throws(() => parseSearchConsoleCsv('x'.repeat(2_000_001)), /too large/);
});
