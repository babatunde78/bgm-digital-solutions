'use strict';

const $ = selector => document.querySelector(selector);
const state = { token: '', live: null, imported: [], demo: false, auditIssues: [] };
const issueStorageKey = 'bgm-seo-health-issues-v1';
const money = (minor, currency) => new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: 2 }).format(minor / 100);
const formatNumber = value => new Intl.NumberFormat().format(value);
const issueRegister = [
  ['Indexing report', '5 Dec 2026', 'Coverage export recorded 15 not-indexed and 3 indexed pages across 3 reasons; inspect each reason in Search Console, as exclusions may be intentional.'],
  ['Sitemap processing', '3 Dec 2026', 'Owner-provided Search Console screenshot showed Success and 13 discovered pages; continue monitoring the live report.'],
  ['Organic attribution', '11 Dec 2026', 'No verified click-to-purchase attribution exists; do not label store sales as organic.']
];
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function loadAuditIssues() {
  try {
    const saved = JSON.parse(localStorage.getItem(issueStorageKey) || '[]');
    return Array.isArray(saved) ? saved.filter(item => typeof item.id === 'string' && typeof item.url === 'string' && typeof item.type === 'string') : [];
  } catch { return []; }
}

function renderAuditIssues() {
  const rows = (state.live ? state.auditIssues : []).map(issue => `<tr><td>${escape(issue.type)}</td><td>${escape(issue.url)}</td><td>${escape(issue.severity)}</td><td>${escape(issue.status || 'open')}</td><td>${escape(issue.evidence)}<br>${escape(issue.recommendation)}</td><td>${escape(issue.lastVerifiedAt || issue.detectedAt || '')}</td><td>${issue.status === 'resolved' ? '' : `<button class="secondary resolve-issue" data-issue-id="${escape(issue.id)}">Mark resolved</button>`}</td></tr>`);
  const summaryRows = issueRegister.map(([title, date, action]) => `<tr><td>${escape(title)}</td><td>Search Console / prior snapshot</td><td>Informational</td><td>Open</td><td>${escape(action)}</td><td>${escape(date)}</td><td></td></tr>`);
  $('#issue-rows').innerHTML = [...summaryRows, ...rows].join('');
}

function saveAuditIssues() {
  localStorage.setItem(issueStorageKey, JSON.stringify(state.auditIssues));
  renderAuditIssues();
}

function currentDataset() {
  if (state.demo) return demoData();
  return state.live;
}

function demoData() {
  const products = [
    { id: 'demo-payroll', name: 'Sample payroll workbook', category: 'Business tools' },
    { id: 'demo-accounting', name: 'Sample accounting workbook', category: 'Finance' },
    { id: 'demo-campus', name: 'Sample campus bursary tool', category: 'Education' }
  ];
  return {
    catalogue: products,
    purchases: [
      { currency: 'NGN', purchases: 12, grossMinor: 5400000, byProduct: { 'demo-payroll': { purchases: 6, grossMinor: 2700000 }, 'demo-accounting': { purchases: 4, grossMinor: 1800000 }, 'demo-campus': { purchases: 2, grossMinor: 900000 } }, byDay: demoDays(12, 5400000) },
      { currency: 'USD', purchases: 3, grossMinor: 12000, byProduct: { 'demo-payroll': { purchases: 2, grossMinor: 8000 }, 'demo-accounting': { purchases: 1, grossMinor: 4000 } }, byDay: demoDays(3, 12000) }
    ],
    sources: { catalogue: 'synthetic demo', verifiedLiveOrders: 'synthetic demo', refunds: 'synthetic demo unavailable', searchConsole: 'synthetic demo', analytics: 'synthetic demo', enquiries: 'synthetic demo', international: 'synthetic demo' },
    demoSearch: [
      { dimension: 'sample payroll software', dimensionType: 'query', clicks: 31, impressions: 240, ctr: 12.9, position: 7.1 },
      { dimension: 'offline accounting workbook', dimensionType: 'query', clicks: 17, impressions: 189, ctr: 9, position: 9.3 },
    { dimension: '/sample-payroll', dimensionType: 'page', clicks: 24, impressions: 208, ctr: 11.5, position: 6.8 },
    { dimension: 'Nigeria', dimensionType: 'country', clicks: 23, impressions: 170, ctr: 13.5, position: 6.2 },
    { dimension: 'United Kingdom', dimensionType: 'country', clicks: 11, impressions: 94, ctr: 11.7, position: 8.1 }
    ]
  };
}

function demoDays(purchases, grossMinor) {
  const days = {};
  for (let offset = 0; offset < 10; offset++) {
    const day = new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
    days[day] = { purchases: offset % 3 === 0 ? 2 : offset % 2, grossMinor: Math.floor(grossMinor / 10) };
  }
  return days;
}

async function connect() {
  const token = $('#admin-token').value;
  $('#status').textContent = 'Checking access…';
  try {
    const response = await fetch('/api/catalog?__bgm_growth_intelligence=1', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not load dashboard.');
    state.token = token;
    state.live = data;
    state.demo = false;
    $('#dashboard').hidden = false;
    $('#access-panel').hidden = true;
    $('#admin-token').value = '';
    $('#mode-badge').textContent = 'Connected live data';
    $('#mode-badge').className = 'badge live';
    $('#date-from').min = data.rangeStart;
    $('#date-from').max = data.rangeEnd;
    $('#date-to').min = data.rangeStart;
    $('#date-to').max = data.rangeEnd;
    $('#updated-at').textContent = `Live order snapshot updated ${new Date(data.generatedAt).toLocaleString()}.`;
    render();
  } catch (error) {
    $('#status').textContent = error.message;
  }
}

function options(selector, values, title) {
  const element = $(selector), selected = element.value;
  element.innerHTML = `<option value="">${title}</option>` + values.map(value => `<option value="${escape(value)}">${escape(value)}</option>`).join('');
  if (values.includes(selected)) element.value = selected;
}

function selectedOrders(data, range = {}) {
  const from = range.from || $('#date-from').value || '0000-01-01', to = range.to || $('#date-to').value || '9999-12-31';
  const currencyFilter = $('#currency-filter').value;
  const productFilter = $('#product-filter').value;
  const selected = [];
  for (const item of data.purchases || []) {
    if (currencyFilter && item.currency !== currencyFilter) continue;
    const productIds = productFilter ? [productFilter] : Object.keys(item.byProduct || {});
    if (!productIds.length) productIds.push('');
    for (const productId of productIds) {
      const productTotal = productId ? item.byProduct?.[productId] : item;
      if (!productTotal) continue;
      let purchases = 0, grossMinor = 0;
      const productDays = productId ? item.byProduct?.[productId]?.byDay || {} : item.byDay || {};
      for (const [day, dayTotal] of Object.entries(productDays)) {
        if (day >= from && day <= to) { purchases += dayTotal.purchases; grossMinor += dayTotal.grossMinor; }
      }
      if (from === '0000-01-01' && to === '9999-12-31') ({ purchases, grossMinor } = productTotal);
      selected.push({ currency: item.currency, productId, purchases, grossMinor });
    }
  }
  return selected;
}

function searchRows(data) {
  const source = $('#source-filter').value;
  if (source === 'orders') return [];
  const rows = state.demo ? data.demoSearch : state.imported;
  const country = $('#country-filter').value, query = $('#query-filter').value.trim().toLowerCase();
  const from = $('#date-from').value, to = $('#date-to').value;
  return rows.filter(row => country ? row.dimensionType === 'country' && row.dimension === country : row.dimensionType !== 'country')
    .filter(row => row.dimensionType !== 'date' || (!from || row.dimension >= from) && (!to || row.dimension <= to))
    .filter(row => !query || row.dimensionType !== 'query' || row.dimension.toLowerCase().includes(query));
}

function render() {
  const data = currentDataset();
  if (!data) return;
  const categories = [...new Set(data.catalogue.map(item => item.category).filter(Boolean))].sort();
  options('#category-filter', categories, 'All categories');
  const countryRows = state.demo ? [{ dimension: 'Nigeria' }, { dimension: 'United Kingdom' }, { dimension: 'Canada' }] : state.imported.filter(row => row.dimensionType === 'country');
  options('#country-filter', [...new Set(countryRows.map(row => row.dimension))].sort(), 'All countries');
  const category = $('#category-filter').value;
  const products = data.catalogue.filter(item => !category || item.category === category);
  options('#product-filter', products.map(item => item.id), 'All products');
  const productSelect = $('#product-filter');
  [...productSelect.options].forEach(option => { if (option.value) option.textContent = data.catalogue.find(item => item.id === option.value)?.name || option.value; });
  const totals = $('#source-filter').value === 'search' ? [] : selectedOrders(data);
  const ordersAvailable = state.demo || data.sources.verifiedLiveOrders === 'connected';
  options('#currency-filter', [...new Set((data.purchases || []).map(item => item.currency))], 'All currencies');
  const rows = searchRows(data);
  const clicks = rows.reduce((sum, row) => sum + row.clicks, 0);
  const impressions = rows.reduce((sum, row) => sum + row.impressions, 0);
  const avgPosition = impressions ? rows.reduce((sum, row) => sum + (row.position == null ? 0 : row.position * row.impressions), 0) / rows.reduce((sum, row) => sum + (row.position == null ? 0 : row.impressions), 0) || null : null;
  const purchaseCount = totals.reduce((sum, item) => sum + item.purchases, 0);
  const revenueCurrencies = [...new Set(totals.map(item => item.currency))];
  $('#kpis').innerHTML = [
    kpi('Search impressions', rows.length ? formatNumber(impressions) : 'Unavailable', rows.length ? 'Imported report rows' : 'Import a Search Console CSV'),
    kpi('Organic search clicks', rows.length ? formatNumber(clicks) : 'Unavailable', 'Search Console clicks, not sessions'),
    kpi('Search CTR', impressions ? `${(clicks / impressions * 100).toFixed(1)}%` : 'Unavailable', 'Clicks ÷ impressions'),
    kpi('Average position', avgPosition ? avgPosition.toFixed(1) : 'Unavailable', 'Impression-weighted where supplied'),
    kpi('Indexed pages', 'Unavailable', 'Use Search Console Page indexing'),
    kpi('Organic visitors', 'Unavailable', 'No analytics read access configured'),
    kpi('Product views', 'Unavailable', 'Events are not queryable from this app'),
    kpi('Checkout starts', 'Unavailable', 'Events are not queryable from this app'),
    kpi('Verified purchases', $('#source-filter').value === 'search' || !ordersAvailable ? 'Unavailable' : formatNumber(purchaseCount), 'Paid, live, non-revoked orders'),
    kpi('Gross sales', !ordersAvailable || !revenueCurrencies.length ? 'Unavailable' : revenueCurrencies.map(currency => { const sum = totals.filter(item => item.currency === currency).reduce((n, item) => n + item.grossMinor, 0); return money(sum, currency); }).join(' · '), 'Shown per currency; not profit'),
    kpi('Product enquiries', data.demo ? 'Demo only' : 'Unavailable', 'Customer enquiry records are not stored'),
    kpi('International activity', data.demo ? 'Demo only' : 'Unavailable', 'No country fields on live orders')
  ].join('');
  renderSources(data.sources);
  const checkout = data.checkoutConfiguration;
  $('#checkout-health').innerHTML = checkout ? Object.entries(checkout).map(([name, ready]) => `<div class="source"><strong>${escape(name.replace(/[A-Z]/g, letter => ' ' + letter).replace(/^./, letter => letter.toUpperCase()))}</strong><span>${ready ? 'Configured' : 'Needs review'}</span></div>`).join('') : '<p class="unavailable">Configuration status is unavailable in this data snapshot.</p>';
  renderAuditIssues();
  renderSearch(rows, clicks, impressions);
  renderFunnel(data.demo, $('#source-filter').value === 'search' || !ordersAvailable ? 'Unavailable' : purchaseCount);
  renderProducts(data, totals, ordersAvailable);
  $('#revenue').innerHTML = !ordersAvailable ? '<p class="unavailable">Order reporting is not connected in this environment.</p>' : revenueCurrencies.length ? revenueCurrencies.map(currency => {
    const value = totals.filter(item => item.currency === currency).reduce((sum, item) => sum + item.grossMinor, 0);
    return `<p><strong>${escape(currency)}</strong> · ${escape(money(value, currency))}</p>`;
  }).join('') : '<p class="unavailable">No verified sales in the selected range.</p>';
  $('#markets').textContent = data.demo ? 'Synthetic sample only · Nigeria 8 · United Kingdom 3 · Canada 1' : 'Country-level store purchases are not recorded. Search Console countries require a CSV export.';
  $('#comparison-results').hidden = $('#compare-filter').value !== 'previous' || state.demo || $('#source-filter').value === 'search';
  if (!$('#comparison-results').hidden) {
    const end = $('#date-to').value || new Date().toISOString().slice(0, 10);
    const start = $('#date-from').value || new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
    const duration = Math.max(1, Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000) + 1);
    const beforeTo = new Date(Date.parse(`${start}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
    const beforeFrom = new Date(Date.parse(`${start}T00:00:00Z`) - duration * 86400000).toISOString().slice(0, 10);
    if (beforeFrom < (data.rangeStart || '0000-01-01')) { $('#comparison-results').textContent = 'Previous-period comparison is unavailable because the selected range is too close to the start of retained order history.'; return; }
    const prior = selectedOrders(data, { from: beforeFrom, to: beforeTo });
    const priorPurchases = prior.reduce((sum, row) => sum + row.purchases, 0), currentPurchases = totals.reduce((sum, row) => sum + row.purchases, 0);
    const change = priorPurchases ? `${((currentPurchases - priorPurchases) / priorPurchases * 100).toFixed(1)}%` : 'not calculated (no prior purchases)';
    $('#comparison-results').textContent = `Previous period (${beforeFrom} to ${beforeTo}): ${formatNumber(priorPurchases)} verified purchases. Current period: ${formatNumber(currentPurchases)} (${change}). Search comparison is unavailable because the imported file is an aggregate report.`;
  }
  $('#data-notice').textContent = state.demo ? 'DEMO MODE · All figures on this page are synthetic examples. They are isolated from live records and are never written to the database.' : data.orderLimitReached ? 'Live paid orders are capped at 10,000 records for this 12-month report. Contact the administrator before treating totals as complete.' : 'Live order totals and imported Search Console data are separate sources. Missing connections are marked unavailable.';
}

function kpi(title, value, detail) { return `<article class="kpi"><span>${escape(title)}</span><strong>${escape(value)}</strong><small>${escape(detail)}</small></article>`; }
function renderSources(sources) {
  $('#source-status').innerHTML = Object.entries({ 'Product catalogue': sources.catalogue, 'Verified orders': sources.verifiedLiveOrders, 'Search Console': state.demo ? 'synthetic demo' : state.imported.length ? 'CSV imported in browser session' : 'CSV not imported', 'Website analytics': sources.analytics, 'Refund records': sources.refunds, 'Customer enquiries': sources.enquiries, 'Country activity': sources.international }).map(([name, status]) => `<div class="source"><strong>${escape(name)}</strong><span>${escape(status || 'unavailable')}</span></div>`).join('');
}
function renderSearch(rows, clicks, impressions) {
  const topRows = rows.slice().sort((a, b) => b.clicks - a.clicks).slice(0, 18), maxClicks = Math.max(1, ...topRows.map(row => row.clicks));
  $('#search-summary').innerHTML = topRows.length ? topRows.map(row => `<div class="bar h${Math.max(1, Math.ceil(row.clicks / maxClicks * 10))}" title="${escape(row.dimension)} · ${row.clicks} clicks" aria-label="${escape(row.dimension)}: ${row.clicks} clicks"></div>`).join('') : '<div class="unavailable">Search performance is unavailable until a Search Console CSV is imported.</div>';
  $('#search-rows').innerHTML = rows.slice().sort((a, b) => b.clicks - a.clicks).slice(0, 15).map(row => `<tr><td>${escape(row.dimension)}</td><td>${formatNumber(row.clicks)}</td><td>${formatNumber(row.impressions)}</td><td>${Number.isFinite(row.ctr) ? `${row.ctr}%` : impressions ? `${(row.clicks / row.impressions * 100).toFixed(1)}%` : '—'}</td><td>${Number.isFinite(row.position) ? row.position.toFixed(1) : '—'}</td></tr>`).join('') || '<tr><td colspan="5">No imported Search Console rows.</td></tr>';
}
function renderFunnel(demo, purchaseCount) {
  const stages = demo ? [['Product views', 86], ['Checkout starts', 21], ['Verified purchases', purchaseCount]] : [['Product views', 'Unavailable'], ['Checkout starts', 'Unavailable'], ['Verified purchases', formatNumber(purchaseCount)]];
  $('#funnel').innerHTML = stages.map(([label, count]) => `<div class="funnel-row"><span>${escape(label)}</span><strong>${escape(count)}</strong></div>`).join('');
}
function renderProducts(data, totals, ordersAvailable) {
  const rows = data.catalogue.filter(product => !$('#category-filter').value || product.category === $('#category-filter').value).filter(product => !$('#product-filter').value || product.id === $('#product-filter').value).map(product => {
    const count = totals.filter(total => !total.productId || total.productId === product.id).reduce((sum, total) => sum + total.purchases, 0);
    return `<tr><td>${escape(product.name)}</td><td>${escape(product.category)}</td><td>${ordersAvailable ? formatNumber(count) : 'Unavailable'}</td></tr>`;
  });
  $('#product-rows').innerHTML = rows.join('') || '<tr><td colspan="3">No products match these filters.</td></tr>';
}
function downloadCsv(filename, rows) {
  const disclaimer = state.demo ? [['DATA MODE', 'SYNTHETIC DEMONSTRATION DATA — NOT REAL BUSINESS RESULTS']] : [];
  const content = [...disclaimer, ...rows].map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  link.download = filename; link.click(); URL.revokeObjectURL(link.href);
}

function weeklySearchRows() {
  const days = searchRows(currentDataset() || {}).filter(row => row.dimensionType === 'date');
  if (!days.length) return [['status', 'detail'], ['unavailable', 'Import a Search Console Date export; aggregate Query or Pages reports do not provide a time series.']];
  const grouped = new Map();
  for (const row of days) {
    const date = new Date(`${row.dimension}T00:00:00Z`), thursday = new Date(date);
    thursday.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1));
    const week = `${thursday.getUTCFullYear()}-W${String(Math.ceil((((thursday - yearStart) / 86400000) + 1) / 7)).padStart(2, '0')}`;
    const current = grouped.get(week) || { clicks: 0, impressions: 0, weightedPosition: 0, positionImpressions: 0 };
    current.clicks += row.clicks; current.impressions += row.impressions;
    if (Number.isFinite(row.position)) { current.weightedPosition += row.position * row.impressions; current.positionImpressions += row.impressions; }
    grouped.set(week, current);
  }
  return [['week', 'clicks', 'impressions', 'ctr percent', 'weighted average position'], ...[...grouped].sort().map(([week, row]) => [week, row.clicks, row.impressions, row.impressions ? (row.clicks / row.impressions * 100).toFixed(2) : '', row.positionImpressions ? (row.weightedPosition / row.positionImpressions).toFixed(2) : ''])];
}

function monthlyOrderRows() {
  const monthly = new Map();
  for (const currency of currentDataset()?.purchases || []) for (const [day, totals] of Object.entries(currency.byDay || {})) {
    const month = day.slice(0, 7), key = `${month}:${currency.currency}`;
    const current = monthly.get(key) || { month, currency: currency.currency, purchases: 0, grossMinor: 0 };
    current.purchases += totals.purchases; current.grossMinor += totals.grossMinor; monthly.set(key, current);
  }
  return [['month', 'currency', 'verified purchases', 'gross minor units'], ...[...monthly.values()].sort((a, b) => a.month.localeCompare(b.month) || a.currency.localeCompare(b.currency)).map(row => [row.month, row.currency, row.purchases, row.grossMinor])];
}

$('#connect-button').addEventListener('click', connect);
$('#admin-token').addEventListener('keydown', event => { if (event.key === 'Enter') connect(); });
$('#seo-report-file').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file || !state.live) return;
  if (file.size > 2_000_000) { $('#seo-report-status').textContent = 'Report exceeds the 2 MB import limit.'; return; }
  try {
    const report = JSON.parse(await file.text());
    if (!report || !Array.isArray(report.issues) || !Array.isArray(report.resolved || []) || report.issues.some(issue => !issue || typeof issue.id !== 'string' || typeof issue.url !== 'string' || typeof issue.type !== 'string')) throw new TypeError('Report format is not recognized.');
    const prior = new Map(state.auditIssues.map(issue => [issue.id, issue]));
    const liveIds = new Set(report.issues.map(issue => issue.id));
    const current = report.issues.map(issue => ({ ...issue, status: prior.get(issue.id)?.status === 'resolved' ? 'open' : issue.status || 'open' }));
    const resolved = (report.resolved || []).map(issue => ({ ...issue, status: 'resolved', lastVerifiedAt: issue.lastVerifiedAt || report.generatedAt || new Date().toISOString() }));
    const absent = report.comparisonComplete === false ? [] : [...prior.values()].filter(issue => !liveIds.has(issue.id) && !(report.resolved || []).some(item => item.id === issue.id)).map(issue => ({ ...issue, status: 'resolved', lastVerifiedAt: report.generatedAt || new Date().toISOString() }));
    state.auditIssues = [...new Map([...prior.values(), ...current, ...resolved, ...absent].map(issue => [issue.id, issue])).values()];
    saveAuditIssues();
    $('#seo-report-status').textContent = `Imported ${current.length} current findings and ${resolved.length} resolved findings from ${report.generatedAt || 'an undated report'}.`;
  } catch (error) { $('#seo-report-status').textContent = error.message; }
});
$('#issue-rows').addEventListener('click', event => {
  const button = event.target.closest('.resolve-issue');
  if (!button || !state.live) return;
  state.auditIssues = state.auditIssues.map(issue => issue.id === button.dataset.issueId ? { ...issue, status: 'resolved', lastVerifiedAt: new Date().toISOString() } : issue);
  saveAuditIssues();
});
$('#export-seo-issues').addEventListener('click', () => {
  if (!state.live) return;
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), issues: state.auditIssues }, null, 2)], { type: 'application/json' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'bgm-seo-issue-register.json'; link.click(); URL.revokeObjectURL(link.href);
});
state.auditIssues = loadAuditIssues();
$('#demo-button').addEventListener('click', () => {
  if (state.demo) {
    state.demo = false;
    if (!state.live) { $('#dashboard').hidden = true; $('#access-panel').hidden = false; $('#admin-token').value = ''; $('#mode-badge').textContent = 'Disconnected'; $('#mode-badge').className = 'badge'; return; }
  } else { state.demo = true; state.imported = []; }
  $('#dashboard').hidden = false; $('#access-panel').hidden = true;
  $('#demo-button').textContent = state.demo ? 'Return to live sign in' : 'View demo';
  $('#mode-badge').textContent = state.demo ? 'Synthetic demo' : 'Connected live data'; $('#mode-badge').className = state.demo ? 'badge demo' : 'badge live'; render();
});
$('#print-button').addEventListener('click', () => window.print());
for (const selector of ['#date-from', '#date-to', '#product-filter', '#category-filter', '#country-filter', '#source-filter', '#compare-filter', '#currency-filter']) $(selector).addEventListener('change', render);
$('#query-filter').addEventListener('input', render);
$('#csv-file').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (state.demo) { $('#status').textContent = 'Exit demo mode and connect live data before importing a real Search Console report.'; event.target.value = ''; return; }
  try {
    state.imported = BgmGrowth.parseSearchConsoleCsv(await file.text());
    if (state.demo) state.demo = false;
    $('#mode-badge').textContent = 'CSV + live order sources'; $('#mode-badge').className = 'badge';
    $('#status').textContent = `Imported ${state.imported.length} rows in this browser session. File was not uploaded.`;
    render();
  } catch (error) { $('#status').textContent = error.message; }
});
$('#clear-csv').addEventListener('click', () => { state.imported = []; $('#csv-file').value = ''; render(); });
$('#export-search').addEventListener('click', () => downloadCsv('bgm-search-performance.csv', [['dimension','type','clicks','impressions','ctr','position'], ...searchRows(currentDataset() || {}).map(row => [row.dimension,row.dimensionType,row.clicks,row.impressions,row.ctr,row.position])]));
$('#export-sales').addEventListener('click', () => downloadCsv('bgm-sales-summary.csv', [['currency','product id','purchases','gross minor units'], ...selectedOrders(currentDataset() || { purchases: [] }).map(row => [row.currency,row.productId,row.purchases,row.grossMinor])]));
$('#export-weekly').addEventListener('click', () => downloadCsv('bgm-weekly-seo.csv', weeklySearchRows()));
$('#export-monthly').addEventListener('click', () => downloadCsv('bgm-monthly-acquisition.csv', monthlyOrderRows()));
$('#export-products').addEventListener('click', () => downloadCsv('bgm-product-performance.csv', [['product','category','currency','verified purchases','gross minor units'], ...(currentDataset()?.catalogue || []).flatMap(product => selectedOrders(currentDataset()).filter(row => row.productId === product.id).map(row => [product.name, product.category, row.currency, row.purchases, row.grossMinor]))]));
$('#export-markets').addEventListener('click', () => downloadCsv('bgm-country-activity.csv', [['country','source','clicks','impressions','ctr percent','average position'], ...searchRows(currentDataset() || {}).filter(row => row.dimensionType === 'country').map(row => [row.dimension, 'Search Console', row.clicks, row.impressions, row.ctr, row.position])]));
$('#export-conversion').addEventListener('click', () => downloadCsv('bgm-conversion-status.csv', [['metric','value','status'], ['product views','', 'not connected'], ['checkout starts','', 'not connected'], ['verified purchases', currentDataset()?.sources.verifiedLiveOrders === 'connected' ? (currentDataset()?.purchases || []).reduce((sum, item) => sum + item.purchases, 0) : '', currentDataset()?.sources.verifiedLiveOrders === 'connected' ? 'verified order records only' : 'not connected'], ['conversion rate','', 'unavailable; no reliable shared visitor/order key']]));
$('#export-issues').addEventListener('click', () => downloadCsv('bgm-seo-issue-register.csv', [['finding','evidence date','next action'], ...issueRegister]));
