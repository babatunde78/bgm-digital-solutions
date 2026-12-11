'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const originalFetch = global.fetch;
const originalEnv = { ...process.env };
const product = { id: 'sample-tool', name: 'Sample Tool', category: 'Tools', short: 'Sample summary', description: 'Sample description', features: ['Works offline'], amounts: { NGN: 500000 }, status: 'published', delivery_ready: true, blob_pathnames: ['sample.zip'] };
let rateCalls = 0;
let itemRows = [];
const savedInputs = [];
before(() => {
  Object.assign(process.env, { SEO_CONTENT_WORKSPACE_ENABLED: 'true', BGM_ADMIN_SECRET: 's'.repeat(40), DELIVERY_SECRET: 'delivery-secret', SITE_URL: 'https://www.bgmsolutions.site', VERCEL_URL: 'preview.example.test', SUPABASE_URL: 'https://database.example.test', SUPABASE_SERVICE_ROLE_KEY: 'service-role-test' });
  global.fetch = async (url, options = {}) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/rpc/store_rate_limit')) { rateCalls++; return { ok: true, text: async () => 'true' }; }
    if (path.endsWith('/products')) return { ok: true, text: async () => JSON.stringify([product]) };
    if (path.endsWith('/seo_content_items')) return { ok: true, text: async () => JSON.stringify(itemRows) };
    if (path.endsWith('/seo_content_settings')) return { ok: true, text: async () => JSON.stringify([{ weekly_target: 1, monthly_target: 4 }]) };
    if (path.endsWith('/rpc/seo_content_save')) {
      const input = JSON.parse(options.body); savedInputs.push(input.p_item);
      return { ok: true, text: async () => JSON.stringify({ id: input.p_id, revision: 1, title: input.p_item.title, approval_status: input.p_item.approvalStatus, primary_keyword: input.p_item.primaryKeyword, draft_content: input.p_item.draftContent }) };
    }
    return { ok: false, text: async () => '' };
  };
});
after(() => { global.fetch = originalFetch; for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key]; Object.assign(process.env, originalEnv); });
function response() { return { headers: {}, setHeader(key, value) { this.headers[key] = value; }, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; }, destroy() {} }; }
async function call(req) { const res = response(); await require('../lib/seo-content-api')(req, res); return res; }

test('content workspace requires the existing admin credential', async () => {
  const beforeCalls = rateCalls;
  const res = await call({ method: 'GET', headers: {}, query: {}, socket: { remoteAddress: '127.0.0.1' } });
  assert.equal(res.statusCode, 401);
  assert.equal(rateCalls, beforeCalls + 1);
  assert.equal(res.headers['Cache-Control'], 'private, no-store');
});

test('unsupported HTTP methods cannot reach the content handler', async () => {
  const beforeCalls = rateCalls;
  const res = await call({ method: 'PUT', headers: { authorization: `Bearer ${process.env.BGM_ADMIN_SECRET}` }, body: {}, query: {}, socket: { remoteAddress: '127.0.0.1' } });
  assert.equal(res.statusCode, 405);
  assert.equal(rateCalls, beforeCalls);
});

test('feature flag keeps the workspace disabled without touching the database', async () => {
  const beforeCalls = rateCalls;
  process.env.SEO_CONTENT_WORKSPACE_ENABLED = 'false';
  const res = await call({ method: 'GET', headers: { authorization: `Bearer ${process.env.BGM_ADMIN_SECRET}` }, query: {}, socket: { remoteAddress: '127.0.0.1' } });
  process.env.SEO_CONTENT_WORKSPACE_ENABLED = 'true';
  assert.equal(res.statusCode, 503);
  assert.equal(rateCalls, beforeCalls);
});

test('authenticated workspace read stays private and returns manual prompts with catalogue data', async () => {
  const res = await call({ method: 'GET', headers: { authorization: `Bearer ${process.env.BGM_ADMIN_SECRET}` }, query: {}, socket: { remoteAddress: '127.0.0.1' } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.products[0].id, 'sample-tool');
  assert.equal(typeof res.body.prompts.draft, 'string');
  assert.equal(res.headers['Cache-Control'], 'private, no-store');
});

test('an unverified or failed draft cannot be approved', async () => {
  const draft = { title: 'Sample guide', contentType: 'product_tutorial', productId: 'sample-tool', targetAudience: 'Owners', primaryKeyword: 'sample guide', secondaryKeywords: [], searchIntent: 'informational', draftContent: 'A short draft.', sourceReferences: [], factVerificationStatus: 'unverified', seoTitle: 'Sample guide', metaDescription: 'Sample guide description.', approvalStatus: 'approved', publicationDate: '' };
  const res = await call({ method: 'POST', headers: { authorization: `Bearer ${process.env.BGM_ADMIN_SECRET}`, origin: 'https://preview.example.test', 'content-type': 'application/json' }, body: { action: 'save', item: draft }, query: {}, socket: { remoteAddress: '127.0.0.1' } });
  assert.equal(res.statusCode, 422);
  assert.equal(res.body.code, 'approval_transition_required');
  assert.ok(res.body.validation.blocking.some(issue => issue.code === 'facts_unverified'));
});

test('approval follows quality review and never publishes automatically', async () => {
  const id = '22222222-2222-4222-8222-222222222222';
  itemRows = [{ id, approval_status: 'in_review', revision: 1 }];
  const words = 'This detailed guide explains the verified product workflow for its intended audience. It describes the published product details and gives readers practical context to decide whether the tool fits their own process. Each factual statement is supported by the official product page supplied below for review.';
  const item = { title: 'Sample tool guide', contentType: 'product_tutorial', productId: 'sample-tool', targetAudience: 'Owners', primaryKeyword: 'sample tool guide', secondaryKeywords: [], searchIntent: 'informational', draftContent: words, sourceReferences: ['https://www.bgmsolutions.site/product.html?id=sample-tool'], factVerificationStatus: 'verified', seoTitle: 'Sample tool guide', metaDescription: 'A sourced guide to the sample tool.', approvalStatus: 'approved', publicationDate: '' };
  const res = await call({ method: 'POST', headers: { authorization: `Bearer ${process.env.BGM_ADMIN_SECRET}`, origin: 'https://preview.example.test', 'content-type': 'application/json' }, body: { action: 'save', id, expectedRevision: 1, item }, query: {}, socket: { remoteAddress: '127.0.0.1' } });
  itemRows = [];
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.publicationEligible, true);
  assert.equal(res.body.published, false);
});

test('imports always become unverified drafts, regardless of exported approval fields', async () => {
  const item = { title: 'Imported guide', contentType: 'product_tutorial', productId: 'sample-tool', targetAudience: 'Owners', primaryKeyword: 'sample tool guide', secondaryKeywords: [], searchIntent: 'informational', draftContent: 'A short imported draft.', sourceReferences: [], factVerificationStatus: 'verified', seoTitle: 'Imported guide', metaDescription: 'Imported description.', approvalStatus: 'approved', publicationDate: '' };
  const res = await call({ method: 'POST', headers: { authorization: `Bearer ${process.env.BGM_ADMIN_SECRET}`, origin: 'https://preview.example.test', 'content-type': 'application/json' }, body: { action: 'import', items: [item] }, query: {}, socket: { remoteAddress: '127.0.0.1' } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.imported, 1);
  assert.equal(savedInputs.at(-1).approvalStatus, 'draft');
  assert.equal(savedInputs.at(-1).factVerificationStatus, 'unverified');
});

test('content writes reject requests from a different origin', async () => {
  const res = await call({ method: 'POST', headers: { authorization: `Bearer ${process.env.BGM_ADMIN_SECRET}`, origin: 'https://attacker.example', 'content-type': 'application/json' }, body: { action: 'targets' }, query: {}, socket: { remoteAddress: '127.0.0.1' } });
  assert.equal(res.statusCode, 403);
});
