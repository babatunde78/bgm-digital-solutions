'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

const originalFetch = global.fetch;
const originalEnv = { ...process.env };
let reads = 0;
before(() => {
  Object.assign(process.env, { GROWTH_INTELLIGENCE_ENABLED: 'true', BGM_ADMIN_SECRET: 'g'.repeat(40), DELIVERY_SECRET: 'delivery-key', SUPABASE_URL: 'https://db.example.test', SUPABASE_SERVICE_ROLE_KEY: 'server-only-key' });
  global.fetch = async url => {
    const path = new URL(url).pathname;
    if (path.endsWith('/rpc/store_rate_limit')) return { ok: true, text: async () => 'true' };
    reads++;
    if (path.endsWith('/products')) return { ok: true, text: async () => JSON.stringify([{ id: 'tool', name: 'Tool', category: 'Business' }]) };
    if (path.endsWith('/store_orders')) return { ok: true, text: async () => JSON.stringify([{ product_id: 'tool', amount: 9900, currency: 'NGN', status: 'paid', environment: 'live', revoked_at: null, paid_at: '2026-12-01T00:00:00Z', email: 'private@example.test' }]) };
    return { ok: false, text: async () => '' };
  };
});
after(() => { global.fetch = originalFetch; for (const key of Object.keys(process.env)) if (!(key in originalEnv)) delete process.env[key]; Object.assign(process.env, originalEnv); });
function response() { return { headers: {}, setHeader(key, value) { this.headers[key] = value; }, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; }, destroy() {} }; }
async function call(headers = {}) { const res = response(); await require('../lib/growth-intelligence-api')({ method: 'GET', headers, socket: { remoteAddress: '127.0.0.1' } }, res); return res; }

test('growth intelligence requires administrator authorization and stays no-store', async () => {
  const beforeReads = reads;
  const res = await call();
  assert.equal(res.statusCode, 401);
  assert.equal(reads, beforeReads);
  assert.equal(res.headers['Cache-Control'], 'private, no-store');
});

test('dashboard API exposes only aggregate verified order metrics and catalogue fields', async () => {
  const res = await call({ authorization: `Bearer ${process.env.BGM_ADMIN_SECRET}` });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.purchases.map(({ currency, purchases, grossMinor }) => ({ currency, purchases, grossMinor })), [{ currency: 'NGN', purchases: 1, grossMinor: 9900 }]);
  assert.ok(Object.values(res.body.checkoutConfiguration).every(value => typeof value === 'boolean'));
  assert.equal(JSON.stringify(res.body).includes('private@example.test'), false);
  assert.equal(JSON.stringify(res.body).includes('server-only-key'), false);
  assert.equal(res.headers['Cache-Control'], 'private, no-store');
});

test('disabled dashboard stops before the database is queried', async () => {
  process.env.GROWTH_INTELLIGENCE_ENABLED = 'false';
  const beforeReads = reads;
  const res = await call({ authorization: `Bearer ${process.env.BGM_ADMIN_SECRET}` });
  process.env.GROWTH_INTELLIGENCE_ENABLED = 'true';
  assert.equal(res.statusCode, 503);
  assert.equal(reads, beforeReads);
});
