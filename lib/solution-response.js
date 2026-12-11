'use strict';
const { getPublicProducts } = require('./catalog');
const { renderSolutionPage, solutionPages } = require('./solutions');

module.exports = async (req, res, path, loadProducts = getPublicProducts) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end();
  }
  const normalized = path.replace(/\/$/, '');
  const valid = /^\/solutions(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){0,2}$/.test(normalized);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  let html;
  try {
    const preview = process.env.VERCEL_ENV === 'preview';
    const page = valid && solutionPages(await loadProducts(), { preview }).get(normalized);
    if (page && normalized !== path) {
      res.setHeader('Location', normalized);
      res.statusCode = 308;
      return res.end();
    }
    html = page
      ? renderSolutionPage(page)
      : '<!doctype html><html lang="en"><meta charset="utf-8"><title>Solution not found | BGM Digital Solutions</title><h1>Solution not found</h1><a href="/#products">Browse the BGM catalogue</a></html>';
    res.statusCode = page ? 200 : 404;
  } catch {
    res.statusCode = 503;
    res.setHeader('Retry-After', '60');
    html = '<!doctype html><html lang="en"><meta charset="utf-8"><title>Solutions temporarily unavailable | BGM Digital Solutions</title><h1>Solutions temporarily unavailable</h1><a href="/#products">Browse the BGM catalogue</a></html>';
  }
  return res.end(req.method === 'HEAD' ? undefined : html);
};
