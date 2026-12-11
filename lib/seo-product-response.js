'use strict';
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { getPublicProducts } = require('./catalog');
const { validProductId, renderProductPage } = require('./seo');

const shell = readFileSync(join(__dirname, '../product.html'), 'utf8');

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end();
  }
  const id = new URL(req.url, 'http://localhost').searchParams.get('id');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  let html;
  try {
    const [product] = validProductId(id) ? await getPublicProducts(id) : [];
    html = renderProductPage(shell, product);
    res.statusCode = 200;
  } catch {
    html = shell;
    res.statusCode = 503;
    res.setHeader('Retry-After', '60');
  }
  return res.end(req.method === 'HEAD' ? undefined : html);
};
