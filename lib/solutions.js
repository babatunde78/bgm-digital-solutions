'use strict';
const defaultTaxonomy = require('./solution-taxonomy');
const { origin, brand, organizationId, websiteId, escape, social, structuredData, productURL, publishedProduct, sharingImages, defaultImage } = require('./seo');

const root = '/solutions';
const whatsapp = 'https://wa.me/2349031921294?text=';

function solutionPages(products, { taxonomy = defaultTaxonomy, preview = false } = {}) {
  const byId = new Map(products.filter(publishedProduct).map(product => [product.id, product]));
  const pages = new Map();
  const parents = [];
  const visible = state => state === 'published' || (preview && state === 'preview');
  const hub = {
    path: root, title: 'Explore BGM solutions', state: 'published',
    description: 'Find BGM products by the work you need to do, from school finance and stock management to document automation.',
    parents: [], products: [], related: []
  };
  const unique = items => [...new Map(items.map(item => [item.id, item])).values()];
  for (const group of taxonomy) {
    const state = group.state ?? 'published';
    if (!visible(state)) continue;
    const parent = { ...group, path: root + '/' + group.slug, state, parents: [hub], related: [] };
    const children = [];
    for (const topic of group.topics) {
      const topicState = topic.state ?? 'published';
      if (!visible(topicState)) continue;
      const entries = [...new Set(topic.products)].map(id => byId.get(id)).filter(Boolean);
      if (!entries.length) continue;
      children.push({
        ...topic, path: parent.path + '/' + topic.slug, parents: [hub, parent], products: entries,
        state: state === 'preview' ? 'preview' : topicState, related: []
      });
    }
    if (!children.length) continue;
    parent.children = children;
    parent.products = unique(children.filter(child => child.state === state).flatMap(child => child.products));
    if (!parent.products.length) parent.state = 'preview';
    const publishedProducts = unique(children.filter(child => child.state === 'published').flatMap(child => child.products));
    for (const child of children) {
      child.related = publishedProducts.filter(item => !child.products.some(product => product.id === item.id)).slice(0, 3);
      pages.set(child.path, child);
    }
    pages.set(parent.path, parent);
    parents.push(parent);
  }
  if (parents.length) {
    hub.children = parents;
    if (parents.every(parent => parent.state === 'preview')) hub.state = 'preview';
    pages.set(root, hub);
  }
  return pages;
}

function productCard(product) {
  const image = sharingImages.get(product.id);
  const detail = new URL(productURL(product.id));
  return `<article class="solution-card">
    ${image ? `<div class="solution-cover"><img src="${escape(image)}" alt="${escape(product.name)} illustrative mockup" loading="lazy" decoding="async" width="640" height="400"></div>` : ''}
    <div class="solution-card-body">
      <h3><a href="${escape(detail.pathname + detail.search)}">${escape(product.name)}</a></h3>
      <p>${escape(product.short || product.description)}</p>
      ${product.features.length ? `<ul>${product.features.slice(0, 3).map(feature => `<li>${escape(feature)}</li>`).join('')}</ul>` : ''}
      ${product.price ? `<p class="small">${escape(product.price)}</p>` : ''}
      <a class="btn" href="${escape(detail.pathname + detail.search)}">View product details<span class="solution-reader-only"> for ${escape(product.name)}</span></a>
    </div>
  </article>`;
}

function renderSolutionPage(page) {
  const url = origin + page.path;
  const title = page.title + ' | ' + brand;
  const image = page.products.map(product => sharingImages.get(product.id)).find(Boolean) || defaultImage;
  const breadcrumb = [{ path: '/', title: 'Home' }, ...page.parents, page];
  const graph = [{
    '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description: page.description,
    inLanguage: 'en', isPartOf: { '@id': websiteId }, publisher: { '@id': organizationId }
  }, {
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumb.map((part, i) => ({
      '@type': 'ListItem', position: i + 1, name: part.title, item: origin + part.path
    }))
  }];
  const socialTags = social({ title, description: page.description, url, image: origin + image, imageAlt: 'BGM Digital Solutions product mockup' });
  const enquiry = whatsapp + encodeURIComponent('Hello BGM, I would like to ask about ' + page.title + '.');
  const showProducts = page.path !== root && page.products.length;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(page.description)}">
<link rel="canonical" href="${escape(url)}">${page.state === 'preview' ? '<meta name="robots" content="noindex,nofollow">' : ''}
${socialTags}${structuredData(graph)}
<link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/solutions.css">
</head><body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header"><a class="brand" href="/"><span class="brand-mark">BGM</span><span>Digital Solutions</span></a>
<button class="menu" type="button" aria-label="Open navigation" aria-controls="site-nav" aria-expanded="false">Menu <span aria-hidden="true">☰</span></button>
<nav id="site-nav" aria-label="Main navigation"><a href="/solutions" aria-current="${page.path === root ? 'page' : 'false'}">Solutions</a><a href="/#products">Guides &amp; tools</a><a href="/#services">Custom services</a><a href="/support.html">Purchase support</a></nav>
</header>
<main id="main" class="detail-page solution-page">
<nav aria-label="Breadcrumb"><ol class="solution-breadcrumb">${breadcrumb.map((part, i) => i === breadcrumb.length - 1
    ? `<li aria-current="page">${escape(part.title)}</li>`
    : `<li><a href="${escape(part.path)}">${escape(part.title)}</a></li>`).join('')}</ol></nav>
<header class="solution-intro"><h1>${escape(page.title)}</h1><p class="page-intro">${escape(page.description)}</p>
<div class="actions"><a class="btn primary" href="${escape(enquiry)}">Ask BGM on WhatsApp</a><a class="btn" href="/#products">Browse the catalogue</a></div></header>
${page.children?.length ? `<section aria-labelledby="topics-heading"><h2 id="topics-heading">Browse by need</h2><ul class="solution-topics">${page.children.map(child =>
    `<li class="solution-card"><h3><a href="${escape(child.path)}">${escape(child.title)}</a></h3><p>${escape(child.description)}</p></li>`).join('')}</ul></section>` : ''}
${showProducts ? `<section aria-labelledby="solution-products"><h2 id="solution-products">BGM products</h2><p>${escape(page.compatibility || 'Open each product for software requirements, package contents and available samples.')}</p><div class="solution-grid">${page.products.map(productCard).join('')}</div></section>` : ''}
${page.resource ? `<section aria-labelledby="solution-preview"><h2 id="solution-preview">Compare or preview</h2><a class="text-link" href="${escape(page.resource[0])}">${escape(page.resource[1])}</a></section>` : ''}
${page.faq ? `<section aria-labelledby="solution-faq"><h2 id="solution-faq">Frequently asked questions</h2><details open><summary>${escape(page.faq[0])}</summary><p>${escape(page.faq[1])}</p></details></section>` : ''}
${page.related.length ? `<section aria-labelledby="solution-related"><h2 id="solution-related">Related products</h2><ul>${page.related.map(product =>
    `<li><a href="/product.html?id=${encodeURIComponent(product.id)}">${escape(product.name)}</a></li>`).join('')}</ul></section>` : ''}
</main>
<footer><a class="brand" href="/"><span class="brand-mark">BGM</span><span>Digital Solutions</span></a><div class="footer-links"><a href="/support.html">Buying &amp; support</a><a href="mailto:bgmsolutionsdigital@gmail.com">Email BGM</a></div></footer>
<script src="/site.js" defer></script></body></html>`;
}

module.exports = { solutionPages, renderSolutionPage };
