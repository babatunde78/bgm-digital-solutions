'use strict';

const issueId = (type, url) => `${type}:${url}`;

function compareReports(current, previous) {
  const oldIssues = new Map((previous?.issues || []).map(issue => [issue.id, issue]));
  const uniqueIssues = [...new Map(current.issues.map(issue => [issue.id, issue])).values()];
  const liveIds = new Set(uniqueIssues.map(issue => issue.id));
  const oldProducts = new Set(previous?.publishedProductIds || []);
  const currentProducts = new Set(current.publishedProductIds || []);
  const oldPages = new Map((previous?.pages || []).map(page => [page.url, page]));
  const canCompare = Boolean(previous && current.comparisonComplete !== false);
  const missingPrior = [...oldIssues.values()].filter(issue => !liveIds.has(issue.id));
  return {
    ...current,
    issues: [...uniqueIssues.map(issue => ({ ...issue, status: oldIssues.has(issue.id) ? 'open' : 'new' })), ...(!canCompare ? missingPrior.map(issue => ({ ...issue, status: 'not-verified' })) : [])],
    resolved: canCompare ? missingPrior.map(issue => ({ ...issue, status: 'resolved', lastVerifiedAt: current.generatedAt })) : [],
    catalogueChanges: canCompare ? { added: [...currentProducts].filter(id => !oldProducts.has(id)), removed: [...oldProducts].filter(id => !currentProducts.has(id)) } : null,
    landingPagePerformance: (current.pages || []).filter(page => page.landingPage).map(page => ({ ...page, previousResponseMs: canCompare ? oldPages.get(page.url)?.responseMs ?? null : null, changeMs: canCompare && oldPages.has(page.url) ? page.responseMs - oldPages.get(page.url).responseMs : null }))
  };
}

function parsePage(url, html, headers = {}) {
  const findings = [];
  const add = (type, severity, evidence, recommendation) => findings.push({ id: issueId(type, url), url, type, severity, evidence, recommendation });
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]?.replace(/<[^>]*>/g, '').trim() || '';
  const description = html.match(/<meta\b(?=[^>]*\bname=["']description["'])(?=[^>]*\bcontent=["']([^"']*)["'])[^>]*>/i)?.[1]?.trim() || '';
  const canonicals = [...html.matchAll(/<link\b(?=[^>]*\brel=["']canonical["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi)].map(match => match[1]);
  if (!title) add('missing-title', 'high', 'No page title found.', 'Add a unique title that accurately describes this page.');
  if (!description) add('missing-description', 'medium', 'No meta description found.', 'Add a concise, factual page description.');
  if (!canonicals.length) add('missing-canonical', 'high', 'No canonical link found.', 'Add the page’s intended canonical URL.');
  let canonicalConflict = canonicals.length > 1;
  try { canonicalConflict ||= canonicals.some(value => new URL(value, url).href !== url); } catch { canonicalConflict = true; }
  if (canonicalConflict) add('conflicting-canonical', 'high', `Canonical values: ${canonicals.join(', ') || 'none'}`, 'Keep one canonical URL that matches the public page URL.');
  if (/\bnoindex\b/i.test(html.match(/<meta\b[^>]*\bname=["']robots["'][^>]*>/i)?.[0] || '') || /noindex/i.test(headers['x-robots-tag'] || '')) add('indexing-restriction', 'medium', 'A noindex directive is present on a sitemap URL.', 'Confirm the page should be excluded; otherwise remove the noindex directive.');
  for (const image of html.matchAll(/<img\b([^>]*)>/gi)) if (!/\balt\s*=/.test(image[1])) add('missing-image-alt', 'low', 'An image has no alt attribute.', 'Provide useful alternative text, or alt="" for decorative images.');
  for (const script of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const graph = JSON.parse(script[1]);
      const nodes = Array.isArray(graph) ? graph : graph['@graph'] || [graph];
      if (!nodes.length || nodes.some(node => !node || typeof node['@type'] !== 'string')) add('invalid-structured-data', 'high', 'A JSON-LD node has no schema type.', 'Use valid schema.org JSON-LD types for every structured-data node.');
      for (const node of nodes) {
        if (node['@type'] === 'Product' && (!node.name || !node.description)) add('invalid-structured-data', 'high', 'Product structured data is missing a name or description.', 'Use the published product name and description.');
        if (node['@type'] === 'Offer' && (!node.price || !node.priceCurrency)) add('invalid-structured-data', 'high', 'Offer structured data is missing price or currency.', 'Use a verified price and currency, or omit the Offer node.');
        if (node['@type'] === 'BreadcrumbList' && !Array.isArray(node.itemListElement)) add('invalid-structured-data', 'medium', 'BreadcrumbList has no itemListElement array.', 'Provide ordered breadcrumb items.');
      }
    } catch { add('invalid-structured-data', 'high', 'A JSON-LD block is not valid JSON.', 'Correct or remove the malformed structured data.'); }
  }
  return { title, description, findings };
}

module.exports = { issueId, compareReports, parsePage };
