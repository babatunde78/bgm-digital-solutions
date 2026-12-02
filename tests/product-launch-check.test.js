'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkProductLaunch } = require('../scripts/check-product-launch');

const id = 'interactive-sales-business-performance-tracker';
const definition = require('../lib/product-import.json').find(product => product.id === id);
const product = { ...definition, assets: definition.blob_pathnames, available: true };
const publicProduct = { id, amounts: definition.amounts, paymentEnabled: true };
const storage = {
  head: async () => ({ url: 'https://example.private.blob.vercel-storage.com/buyer.zip', size: 1 }),
  get: async () => ({ statusCode: 200, stream: new ReadableStream({ start(controller) { controller.enqueue(Uint8Array.of(1)); controller.close(); } }) })
};

test('launch check passes for the approved price, readable private files and buyable public listing', async () => {
  const report = await checkProductLaunch(id, {
    getProduct: async () => product,
    publicCatalogue: async () => [publicProduct],
    storage
  });
  assert.deepEqual(report.issues, []);
});

test('launch check reports a missing record, unavailable private file and absent public listing', async () => {
  const paths = [];
  const report = await checkProductLaunch(id, {
    getProduct: async () => null,
    publicCatalogue: async () => [],
    storage: { head: async path => { paths.push(path); throw new Error('private provider details'); } }
  });
  assert.deepEqual(paths, definition.blob_pathnames);
  assert.deepEqual(report.issues, [
    'Catalogue record is missing.',
    'Private file 1 could not be verified.',
    'Product is missing from the public catalogue.'
  ]);
});

test('launch check flags price drift and checkout disabled in the public catalogue', async () => {
  const mismatchedAmounts = { NGN: 1600000 };
  const report = await checkProductLaunch(id, {
    getProduct: async () => ({ ...product, amounts: mismatchedAmounts }),
    publicCatalogue: async () => [{ ...publicProduct, amounts: mismatchedAmounts, paymentEnabled: false }],
    storage
  });
  assert.deepEqual(report.issues, [
    'Catalogue price differs from the approved price.',
    'Public catalogue price differs from the approved price.',
    'Checkout is unavailable in the public catalogue.'
  ]);
});
