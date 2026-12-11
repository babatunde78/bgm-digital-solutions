'use strict';
const { getPublicProducts } = require('./catalog');
const { renderSitemap } = require('./seo');
const { solutionPages } = require('./solutions');

module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end();
  }
  let xml;
  try {
    const products = await getPublicProducts();
    xml = renderSitemap(products, [...solutionPages(products).values()]);
  } catch {
    res.statusCode = 503;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Retry-After', '60');
    return res.end();
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
  return res.end(req.method === 'HEAD' ? undefined : xml);
};
