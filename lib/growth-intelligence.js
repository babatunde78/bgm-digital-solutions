'use strict';

function summarizeOrders(rows) {
  const totals = new Map();
  for (const row of rows) {
    if (row.status !== 'paid' || row.revoked_at || row.environment !== 'live' || !/^[A-Z]{3}$/.test(row.currency) || !Number.isSafeInteger(row.amount) || row.amount < 0) continue;
    const current = totals.get(row.currency) || { purchases: 0, grossMinor: 0, byDay: {}, byProduct: {} };
    current.purchases++;
    current.grossMinor += row.amount;
    const day = typeof row.paid_at === 'string' ? row.paid_at.slice(0, 10) : 'unknown';
    current.byDay[day] ||= { purchases: 0, grossMinor: 0 };
    current.byDay[day].purchases++;
    current.byDay[day].grossMinor += row.amount;
    current.byProduct[row.product_id] ||= { purchases: 0, grossMinor: 0, byDay: {} };
    const product = current.byProduct[row.product_id];
    product.purchases++;
    product.grossMinor += row.amount;
    product.byDay[day] ||= { purchases: 0, grossMinor: 0 };
    product.byDay[day].purchases++;
    product.byDay[day].grossMinor += row.amount;
    totals.set(row.currency, current);
  }
  return [...totals].map(([currency, value]) => ({ currency, ...value }));
}

function parseSearchConsoleCsv(text) {
  if (typeof text !== 'string' || text.length > 2_000_000) throw new TypeError('CSV file is too large or invalid.');
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted && char === '"' && text[i + 1] === '"') { field += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (!quoted && char === ',') { row.push(field); field = ''; }
    else if (!quoted && (char === '\n' || char === '\r')) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some(cell => cell.trim())) rows.push(row);
      row = [];
    } else field += char;
  }
  if (quoted) throw new TypeError('CSV contains an unfinished quoted field.');
  if (field || row.length) { row.push(field); rows.push(row); }
  const headerIndex = rows.findIndex(candidate => candidate.some(value => /^(query|page|date|country|top queries|top pages|top countries)$/i.test(value.trim())) && candidate.some(value => /^clicks$/i.test(value.trim())));
  if (headerIndex < 0) throw new TypeError('CSV must contain Search Console query, page or date rows with clicks and impressions.');
  const headers = rows[headerIndex].map(value => ({ 'top queries': 'query', 'top pages': 'page', 'top countries': 'country' }[value.trim().toLowerCase()] || value.trim().toLowerCase()));
  const index = name => headers.indexOf(name);
  const result = rows.slice(headerIndex + 1).map(values => ({
    dimension: values[index('query')] ?? values[index('page')] ?? values[index('date')] ?? values[index('country')] ?? '',
    dimensionType: ['query', 'page', 'date', 'country'].find(type => index(type) >= 0) || 'unknown',
    clicks: Number(values[index('clicks')]), impressions: Number(values[index('impressions')]),
    ctr: values[index('ctr')] === undefined ? null : (() => { const raw = values[index('ctr')].trim(); const value = Number(raw.replace('%', '')); return raw.includes('%') || value > 1 ? value : value * 100; })(),
    position: values[index('position')] === undefined ? null : Number(values[index('position')])
  })).filter(item => item.dimension && Number.isFinite(item.clicks) && Number.isFinite(item.impressions));
  if (!result.length) throw new TypeError('No valid Search Console rows were found.');
  return result;
}

const growthCore = { summarizeOrders, parseSearchConsoleCsv };
if (typeof module !== 'undefined') module.exports = growthCore;
if (typeof globalThis !== 'undefined') globalThis.BgmGrowth = growthCore;
