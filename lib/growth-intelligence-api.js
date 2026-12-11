'use strict';

const { endpoint, equal, HttpError } = require('./http');
const { query, rateLimit } = require('./db');
const { growthIntelligenceConfigured, checkoutChecks } = require('./config');
const { summarizeOrders } = require('./growth-intelligence');

async function recentOrders() {
  const rows = [];
  const cutoff = encodeURIComponent(new Date(Date.now() - 366 * 86400000).toISOString());
  for (let offset = 0; offset < 10000; offset += 1000) {
    const page = await query(`store_orders?environment=eq.live&status=eq.paid&revoked_at=is.null&paid_at=gte.${cutoff}&select=product_id,amount,currency,status,environment,revoked_at,paid_at&order=paid_at.desc&limit=1000`, { headers: { Range: `${offset}-${offset + 999}` } });
    rows.push(...page);
    if (page.length < 1000) return { rows, truncated: false };
  }
  return { rows, truncated: true };
}

module.exports = (req, res) => endpoint('GET', async (request, response) => {
  if (!growthIntelligenceConfigured()) throw new HttpError(503, 'Growth Intelligence is not enabled.', 'growth_intelligence_unavailable');
  await rateLimit(request, 'growth-intelligence', 20);
  if (!equal(request.headers.authorization, `Bearer ${process.env.BGM_ADMIN_SECRET}`)) throw new HttpError(401, 'Admin access required.', 'admin_required');
  const [products, orderResult] = await Promise.all([
    query('products?status=eq.published&select=id,name,category&order=name.asc&limit=500'),
    recentOrders().catch(() => null)
  ]);
  return response.status(200).json({
    generatedAt: new Date().toISOString(), rangeStart: new Date(Date.now() - 366 * 86400000).toISOString().slice(0, 10), rangeEnd: new Date().toISOString().slice(0, 10),
    catalogue: products.map(({ id, name, category }) => ({ id, name, category })),
    checkoutConfiguration: checkoutChecks(),
    purchases: orderResult ? summarizeOrders(orderResult.rows) : null,
    orderLimitReached: orderResult?.truncated || false,
    sources: { catalogue: 'connected', verifiedLiveOrders: orderResult ? 'connected' : 'not-connected', refunds: 'not-recorded', searchConsole: 'csv-import', analytics: 'not-connected', enquiries: 'not-stored', international: 'not-available' }
  });
})(req, res);
