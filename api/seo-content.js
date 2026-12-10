'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { endpoint, equal, HttpError } = require('../lib/http');
const { query, rpc, rateLimit } = require('../lib/db');
const { seoAdminConfigured } = require('../lib/config');
const { getPublicProducts, normalize } = require('../lib/catalog');
const { staticPages } = require('../lib/seo');
const { solutionPages } = require('../lib/solutions');
const { CONTENT_TYPES, SEARCH_INTENTS, FACT_STATES, APPROVAL_STATES, validateSeoContent, publicationReadiness } = require('../lib/seo-content');

function authorize(req) {
  if (!equal(req.headers.authorization, `Bearer ${process.env.BGM_ADMIN_SECRET}`)) throw new HttpError(401, 'Admin access required.', 'admin_required');
}

function requireSameOrigin(req) {
  const allowed = [require('../lib/config').siteUrl(), process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null].filter(Boolean);
  if (typeof req.headers.origin !== 'string' || !allowed.includes(req.headers.origin)) throw new HttpError(403, 'Please use the SEO workspace on this site.');
}

function parseBody(req) {
  let value;
  try { value = req.body; } catch { throw new HttpError(400, 'Invalid request.'); }
  if (!String(req.headers['content-type'] || '').startsWith('application/json') || !value || typeof value !== 'object' || Array.isArray(value) || Buffer.isBuffer(value)) throw new HttpError(400, 'Invalid request.');
  if (JSON.stringify(value).length > 1000000) throw new HttpError(413, 'Request is too large.');
  return value;
}

function normalizedItem(item, products) {
  if (!item || typeof item !== 'object' || !Array.isArray(item.secondaryKeywords) || !Array.isArray(item.sourceReferences)) throw new HttpError(400, 'The content draft is incomplete.');
  for (const [field, max] of [['title', 240], ['targetAudience', 500], ['primaryKeyword', 200], ['draftContent', 20000], ['seoTitle', 240], ['metaDescription', 500]]) {
    if (typeof item[field] !== 'string' || item[field].length > max) throw new HttpError(400, `Invalid ${field}.`);
  }
  if (item.secondaryKeywords.length > 30 || item.secondaryKeywords.some(value => typeof value !== 'string' || value.length > 200)) throw new HttpError(400, 'Invalid secondary keywords.');
  if (item.sourceReferences.length > 30 || item.sourceReferences.some(value => typeof value !== 'string' || value.length > 2048)) throw new HttpError(400, 'Invalid source references.');
  if (item.productId !== null && item.productId !== undefined && (typeof item.productId !== 'string' || !products.some(product => product.id === item.productId))) throw new HttpError(400, 'Choose a currently published product.');
  if (!CONTENT_TYPES.includes(item.contentType) || !SEARCH_INTENTS.includes(item.searchIntent) || !FACT_STATES.includes(item.factVerificationStatus) || !APPROVAL_STATES.includes(item.approvalStatus)) throw new HttpError(400, 'Choose valid content, intent, verification and approval options.');
  if (item.publicationDate) {
    const date = new Date(`${item.publicationDate}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.publicationDate) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== item.publicationDate) throw new HttpError(400, 'Enter a valid publication planning date.');
  }
  return {
    title: item.title, contentType: item.contentType, productId: item.productId || null, targetAudience: item.targetAudience,
    primaryKeyword: item.primaryKeyword, secondaryKeywords: item.secondaryKeywords, searchIntent: item.searchIntent,
    draftContent: item.draftContent, sourceReferences: item.sourceReferences, factVerificationStatus: item.factVerificationStatus,
    seoTitle: item.seoTitle, metaDescription: item.metaDescription, approvalStatus: item.approvalStatus,
    publicationDate: item.publicationDate || ''
  };
}

function knownPublicRoutes(products) {
  const serviceRoutes = [...require('../scripts/service-pages').generate().keys()].map(route => '/' + route);
  return [...staticPages, '/services.html', '/sitemap.xml', ...solutionPages(products).keys(), ...serviceRoutes];
}

module.exports = (req, res) => endpoint(req.method === 'GET' ? 'GET' : 'POST', async (request, response) => {
  if (!seoAdminConfigured()) throw new HttpError(503, 'The SEO workspace is not configured.', 'seo_workspace_unavailable');
  await rateLimit(request, 'seo-content', 30);
  authorize(request);
  if (request.method === 'GET') {
    const itemId = request.query?.revisions;
    if (itemId) {
      if (!/^[0-9a-f-]{36}$/i.test(itemId)) throw new HttpError(400, 'Invalid content item.');
      const revisions = await query(`seo_content_revisions?item_id=eq.${encodeURIComponent(itemId)}&select=revision,snapshot,changed_at&order=revision.desc&limit=50`);
      return response.status(200).json({ revisions });
    }
    const [items, products, settings, rawProducts] = await Promise.all([
      query('seo_content_items?select=*&order=updated_at.desc&limit=200'),
      getPublicProducts(),
      query('seo_content_settings?select=weekly_target,monthly_target&limit=1'),
      query('products?status=eq.published&select=id,status,delivery_ready,blob_pathnames,amounts')
    ]);
    const prompts = Object.fromEntries(['draft', 'review'].map(name => [name, fs.readFileSync(path.resolve(__dirname, '../prompts/seo-content', name + '.md'), 'utf8')]));
    const deliveryReady = new Map(rawProducts.map(row => { const product = normalize(row); return [product.id, product.available]; }));
    return response.status(200).json({ items, products: products.map(({ id, name, category, short, description, features, amounts, paymentEnabled }) => ({ id, name, category, short, description, features, amounts, paymentEnabled, deliveryReady: deliveryReady.get(id) === true })), settings: settings[0] || { weekly_target: 1, monthly_target: 4 }, prompts });
  }

  requireSameOrigin(request);
  const input = parseBody(request);
  if (input.action === 'targets') {
    if (!Number.isInteger(input.weeklyTarget) || input.weeklyTarget < 0 || input.weeklyTarget > 100 || !Number.isInteger(input.monthlyTarget) || input.monthlyTarget < 0 || input.monthlyTarget > 500) throw new HttpError(400, 'Editorial targets must be whole numbers in the allowed range.');
    await query('seo_content_settings?on_conflict=id', { method: 'POST', body: JSON.stringify({ id: true, weekly_target: input.weeklyTarget, monthly_target: input.monthlyTarget }), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
    return response.status(200).json({ weeklyTarget: input.weeklyTarget, monthlyTarget: input.monthlyTarget });
  }
  if (input.action === 'import') {
    if (!Array.isArray(input.items) || !input.items.length || input.items.length > 10) throw new HttpError(400, 'Import between 1 and 10 drafts per request.');
    const products = await getPublicProducts();
    const currentItems = await query('seo_content_items?select=id,title,primary_keyword,draft_content,approval_status,revision&limit=200');
    const knownRoutes = knownPublicRoutes(products);
    const results = [];
    const drafts = input.items.map(source => normalizedItem({ ...source, productId: source.productId || null, approvalStatus: 'draft', factVerificationStatus: 'unverified' }, products));
    for (const item of drafts) {
      const product = products.find(candidate => candidate.id === item.productId) || null;
      const validation = validateSeoContent(item, { product, products, knownRoutes, items: currentItems.map(row => ({ id: row.id, title: row.title, primaryKeyword: row.primary_keyword, draftContent: row.draft_content })) });
      try {
        const saved = await rpc('seo_content_save', { p_id: crypto.randomUUID(), p_item: item, p_expected_revision: null });
        const record = Array.isArray(saved) ? saved[0] : saved;
        results.push({ item: record, validation });
        currentItems.push({ id: record.id, title: record.title, primary_keyword: record.primary_keyword, draft_content: record.draft_content, approval_status: record.approval_status, revision: record.revision });
      } catch {
        results.push({ error: 'This draft could not be saved. Retry it after checking workspace availability.' });
      }
    }
    return response.status(200).json({ results, imported: results.filter(result => result.item).length, failed: results.filter(result => result.error).length });
  }
  if (input.action !== 'save') throw new HttpError(400, 'Choose a supported workspace action.');
  const products = await getPublicProducts();
  const item = normalizedItem(input.item, products);
  const currentItems = await query('seo_content_items?select=id,title,primary_keyword,draft_content,approval_status,revision&limit=200');
  const product = products.find(candidate => candidate.id === item.productId) || null;
  const knownRoutes = knownPublicRoutes(products);
  const report = validateSeoContent(item, { product, products, knownRoutes, items: currentItems.map(row => ({ id: row.id, title: row.title, primaryKeyword: row.primary_keyword, draftContent: row.draft_content })) });
  if (item.approvalStatus === 'approved') {
    const previous = currentItems.find(existing => existing.id === input.id);
    if (!previous || previous.approval_status !== 'in_review') return response.status(422).json({ error: 'Move this draft through quality review before human approval.', code: 'approval_transition_required', validation: report });
    if (report.blocking.length) return response.status(422).json({ error: 'Resolve the blocking quality checks before approval.', code: 'quality_checks_failed', validation: report });
  }
  const id = input.id || crypto.randomUUID();
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(400, 'Invalid content item identifier.');
  if (input.expectedRevision !== null && input.expectedRevision !== undefined && (!Number.isInteger(input.expectedRevision) || input.expectedRevision < 1)) throw new HttpError(400, 'Invalid expected revision.');
  const existing = currentItems.find(candidate => candidate.id === id);
  if (input.expectedRevision !== null && input.expectedRevision !== undefined && existing && existing.revision !== input.expectedRevision) return response.status(409).json({ error: 'This draft changed in another session. Reload the latest revision before saving.', code: 'revision_conflict' });
  const saved = await rpc('seo_content_save', { p_id: id, p_item: item, p_expected_revision: input.expectedRevision ?? null });
  const record = Array.isArray(saved) ? saved[0] : saved;
  return response.status(200).json({ item: record, validation: report, publicationEligible: publicationReadiness(item, report), published: false });
})(req, res);
