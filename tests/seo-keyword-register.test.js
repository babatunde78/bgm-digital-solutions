'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const register = require('../config/seo-keyword-register.json');
const services = require('../config/service-offerings.json');
const taxonomy = require('../lib/solution-taxonomy');
const { validateKeywordRegister, keywordOverlapWarnings } = require('../lib/seo-keyword-register');

const landingPaths = new Set(['/solutions']);
for (const category of taxonomy) {
  landingPaths.add('/solutions/' + category.slug);
  for (const topic of category.topics) landingPaths.add('/solutions/' + category.slug + '/' + topic.slug);
}

test('published catalogue products and service pages are mapped as unapproved drafts', () => {
  assert.equal(register.records.filter(record => record.entityType === 'product').length, 39);
  assert.equal(register.records.filter(record => record.entityType === 'service').length, services.topics.length);
  assert.deepEqual(validateKeywordRegister(register), []);
  assert.ok(register.records.every(record => record.status === 'draft' && record.approvalStatus === 'pending'));
  for (const record of register.records) {
    assert.ok(record.relatedLandingPages.every(page => landingPaths.has(page)), record.id);
  }
});

test('Search Console evidence is recorded without overstating product-query validation', () => {
  assert.equal(register.searchConsoleContext.queryRowsAvailable, true);
  assert.deepEqual(register.searchConsoleContext.observedQueries.map(row => row.query), [
    'bgm solutions', 'bgm solution', 'bgm digital'
  ]);
  assert.deepEqual(register.searchConsoleContext.productPageEvidence, {
    path: '/product.html?id=school-fee-reconciliation',
    clicks: 0,
    impressions: 12
  });
  const schoolFee = register.records.find(record => record.productId === 'school-fee-reconciliation');
  assert.deepEqual(schoolFee.searchConsolePageFilter, {
    displayedStartDate: '2026-11-05',
    displayedEndDate: '2026-12-03',
    clicks: 0,
    impressions: 12,
    ctrPercent: 0,
    averagePosition: 7.4,
    visibleQueryRows: 0,
    note: 'The three-month selection contained only this available date span; no older results were shown.'
  });
  assert.equal(schoolFee.metadataRecommendationDraft.approvalStatus, 'pending');
  assert.match(schoolFee.metadataRecommendationDraft.title, /School Fees Management System/);
  assert.ok(register.records.every(record => record.evidence.status === 'unverified_suggestion'));
  assert.ok(register.records.every(record => record.evidence.searchConsole === 'no_product_query_evidence_in_visible_rows'));
});

test('register reports related page targets for human overlap review', () => {
  const warnings = keywordOverlapWarnings(register.records);
  assert.ok(warnings.some(warning => warning.group === 'rental-management' && warning.records.length === 4));
  assert.ok(warnings.some(warning => warning.group === 'university-bursary-tools' && warning.records.length === 5));
  assert.equal(warnings.filter(warning => warning.kind === 'duplicate_primary').length, 0);
});

test('register validator rejects duplicate primary phrases and non-draft approval', () => {
  const duplicate = structuredClone(register);
  duplicate.records[1].keywords.primary = [...duplicate.records[0].keywords.primary];
  duplicate.records[1].status = 'published';
  assert.ok(validateKeywordRegister(duplicate).some(error => error.includes('unapproved draft')));
  assert.ok(keywordOverlapWarnings(duplicate.records).some(warning => warning.kind === 'duplicate_primary'));
});
