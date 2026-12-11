'use strict';
const { endpoint } = require('../lib/http');
const { getPublicProducts } = require('../lib/catalog');
const catalogue = endpoint('GET', async (req, res) => res.status(200).json({ products: await getPublicProducts() }));

module.exports = (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const route = req.query?.__bgm_seo ?? url.searchParams.get('__bgm_seo');
  if (req.query?.__bgm_seo_content === '1' || url.searchParams.get('__bgm_seo_content') === '1') return require('../lib/seo-content-api')(req, res);
  if (req.query?.__bgm_growth_intelligence === '1' || url.searchParams.get('__bgm_growth_intelligence') === '1') return require('../lib/growth-intelligence-api')(req, res);
  if (url.pathname === '/solutions' || url.pathname.startsWith('/solutions/')) {
    return require('../lib/solution-response')(req, res, url.pathname);
  }
  if (route === 'solutions') {
    const suffix = req.query?.__bgm_path ?? url.searchParams.get('__bgm_path');
    return require('../lib/solution-response')(req, res, typeof suffix === 'string' && suffix ? '/solutions/' + suffix : '/solutions');
  }
  if (url.pathname === '/product.html' || route === 'product') return require('../lib/seo-product-response')(req, res);
  if (url.pathname === '/sitemap.xml' || route === 'sitemap') return require('../lib/seo-sitemap-response')(req, res);
  return catalogue(req, res);
};
