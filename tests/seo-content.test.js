'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateSeoContent, publicationReadiness } = require('../lib/seo-content');

const product = {
  id: 'sample-tool', name: 'Sample Tool', short: 'A verified sample.', description: 'A verified description.',
  features: ['Works with Excel desktop'], amounts: { NGN: 500000 }, paymentEnabled: true
};
const base = {
  title: 'A useful guide', contentType: 'product_tutorial', productId: product.id,
  targetAudience: 'Small business owners', primaryKeyword: 'sample tool guide', secondaryKeywords: ['sample tool'],
  searchIntent: 'informational', draftContent: 'This detailed guide explains the sample tool using its verified features and provides practical context for owners. It describes the published workflow, explains when the product may be useful, and identifies the source material that supports each factual statement. Readers can review the product page for current details before deciding whether the tool suits their own process.',
  sourceReferences: ['https://www.bgmsolutions.site/product.html?id=sample-tool'],
  factVerificationStatus: 'verified', seoTitle: 'Sample Tool Guide', metaDescription: 'A guide to the sample tool.'
};

test('accurate sourced content can become publication eligible only after approval', () => {
  const report = validateSeoContent(base, { product, items: [], products: [product] });
  assert.deepEqual(report.blocking, []);
  assert.equal(publicationReadiness(base, report), false);
  assert.equal(publicationReadiness({ ...base, approvalStatus: 'approved' }, report), true);
});

test('unsupported claims and unverified facts block approval', () => {
  const report = validateSeoContent({ ...base, draftContent: 'The best guaranteed tool with 5-star reviews.' , factVerificationStatus: 'unverified' }, { product, items: [], products: [product] });
  assert.ok(report.blocking.some(issue => issue.code === 'unsupported_claim'));
  assert.ok(report.blocking.some(issue => issue.code === 'facts_unverified'));
});

test('catalogue price conflicts and exact duplicate drafts are detected', () => {
  const priceReport = validateSeoContent({ ...base, draftContent: 'Pay NGN 10,000 for this product. ' + 'Useful sourced information. '.repeat(12) }, { product, products: [product], items: [] });
  const duplicateReport = validateSeoContent({ ...base }, {
    product, products: [product], items: [{ id: 'existing', title: 'Another draft', draftContent: base.draftContent }]
  });
  assert.ok(priceReport.blocking.some(issue => issue.code === 'price_mismatch'));
  assert.ok(duplicateReport.blocking.some(issue => issue.code === 'duplicate_content'));
});

test('keyword repetition and malformed source references are surfaced', () => {
  const report = validateSeoContent({ ...base, draftContent: 'sample tool guide '.repeat(40), sourceReferences: ['not a url'] }, { product, items: [], products: [product] });
  assert.ok(report.warnings.some(issue => issue.code === 'keyword_repetition'));
  assert.ok(report.blocking.some(issue => issue.code === 'invalid_source'));
});

test('internal links must match a known public route', () => {
  const report = validateSeoContent({ ...base, draftContent: `${base.draftContent} Read more at /missing-page.` }, { product, items: [], products: [product], knownRoutes: ['/support.html'] });
  assert.ok(report.blocking.some(issue => issue.code === 'broken_internal_link'));
});
