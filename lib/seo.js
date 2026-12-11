'use strict';

const origin = 'https://www.bgmsolutions.site';
const brand = 'BGM Digital Solutions';
const organizationId = origin + '/#organization';
const websiteId = origin + '/#website';
const businessName = 'Business Growth & Management Digital Solutions';
const supportEmail = 'bgmsolutionsdigital@gmail.com';
const whatsappNumber = '+2349031921294';
const whatsappUrl = 'https://wa.me/2349031921294';
const linkedinUrl = 'https://www.linkedin.com/in/babatunde-gbadamosi-b3aab0153/';
const staticPages = ['/', '/support.html', '/campus-bursary.html', '/campus-documents.html', '/international.html'];
const servicePaths = ['/services.html', ...require('../config/service-offerings.json').topics.map(topic => '/services/' + topic.id + '.html')];
const defaultImage = '/assets/bgm-guides-mockup.jpg';
const sharingImages = new Map([
  ['smartquote-offline', '/assets/smartquote-offline-mockup-v2.jpg'],
  ['sales-to-bank-reconciliation-assistant', '/assets/sales-to-bank-reconciliation-assistant-mockup.png'],
  ['interactive-customer-sales-order-receivables', '/assets/interactive-customer-sales-order-receivables-v1.png'],
  ['budget-cashflow-planning', '/assets/budget-cashflow-planning-v1.0.0.png'],
  ['interactive-sales-business-performance-tracker', '/assets/interactive-sales-business-performance-tracker-dashboard.png'],
  ['interactive-inventory-stock', '/assets/interactive-inventory-stock-mockup-v1.webp'],
  ['rent-collection-owner-payout-manager', '/assets/rent-collection-owner-payout-manager-v1.jpg'],
  ['rental-payout-dashboard', '/assets/rental-payout-dashboard-v17.jpg'],
  ['500-business-prompts', '/assets/business-prompts.jpg'],
  ['ai-side-hustles', '/assets/ai-side-hustles.jpg'],
  ['aluminium-job-costing', '/assets/aluminium-job-costing.jpg'],
  ['bakery-recipe-costing', '/assets/bakery-recipe-costing.jpg'],
  ['batch-and-balance', '/assets/batch-and-balance.jpg'],
  ['bgm-collections-bank', '/assets/collections-bank.jpg'],
  ['campus-bursary-documents', '/assets/campus-documents-pdf-mockup-v0.1.1.png'],
  ['campus-bursary-full-excel', '/assets/campus-bursary-full-excel.jpg'],
  ['campus-bursary-package-a', '/assets/campus-bursary-a.jpg'],
  ['campus-bursary-package-b', '/assets/campus-bursary-b.jpg'],
  ['client-pack-assembler', '/assets/client-pack-assembler-mockup.png'],
  ['contractor-cash-flow-planner', '/assets/contractor-cash-flow-planner-mockup.jpg'],
  ['drinks-stock-customer-book', '/assets/drinks-stock-customer-book-mockup-v2.jpg'],
  ['first-upwork-client', '/assets/upwork.jpg'],
  ['five-guide-bundle', '/assets/five-guide-bundle.jpg'],
  ['furniture-quote-invoice', '/assets/furniture-quote-invoice-mockup.png'],
  ['herbal-plant-research-workbook', '/assets/herbal-plant-research-workbook-dashboard.png'],
  ['nigeria-small-employer-payroll', '/assets/nigeria-small-employer-payroll-mockup-v1.1.webp'],
  ['nursing-mathematics-mastery', '/assets/nursing-mathematics-mastery-mockup-v2.jpg'],
  ['nursing-research-biostatistics-assistant', '/assets/research-biostatistics-mockup-v0.1.5.jpg'],
  ['paint-job-ledger', '/assets/paint-job-ledger-mockup.png'],
  ['questionnaire-data-checking', '/assets/questionnaire-data-checking-mockup-v1.png'],
  ['questionnaire-research-design-alignment', '/assets/questionnaire-research-design-alignment-mockup.jpg'],
  ['questionnaire-scale-scoring', '/assets/questionnaire-scale-scoring-dashboard.jpg'],
  ['remote-job-2026-2027', '/assets/remote-jobs.jpg'],
  ['rent-clear', '/assets/rent-clear-mockup.png'],
  ['rental-income-arrears-ledger', '/assets/rental-income-arrears-ledger-mockup-v2.jpg'],
  ['sales-settlement-reconciler', '/assets/sales-settlement-reconciler-mockup.png'],
  ['scholarships-abroad', '/assets/scholarships.jpg'],
  ['school-fee-reconciliation', '/assets/school-fee-reconciliation.jpg'],
  ['social-seller-bookkeeping', '/assets/social-seller-bookkeeping.jpg'],
  ['training-certificate-generator', '/assets/training-certificate-generator-v1.1.0.png']
]);

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);
const validProductId = id => typeof id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
const productURL = id => origin + '/product.html?id=' + encodeURIComponent(id);
const publishedProduct = product => product.status === 'live' && validProductId(product.id);

function social({ title, description, url, image, imageAlt }) {
  const openGraph = {
    type: 'website', site_name: brand, title, description, url, image, 'image:alt': imageAlt
  };
  const twitter = { card: 'summary_large_image', title, description, image, 'image:alt': imageAlt };
  return [
    ...Object.entries(openGraph).map(([name, value]) => `<meta property="og:${name}" content="${escape(value)}">`),
    ...Object.entries(twitter).map(([name, value]) => `<meta name="twitter:${name}" content="${escape(value)}">`)
  ].join('\n');
}

function structuredData(items) {
  if (!items.length) return '';
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': items }).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

function renderStaticPage(html, route) {
  const url = origin + route;
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)">/)?.[1];
  if (!title || !description) throw new Error(`Missing static SEO metadata for ${route}`);
  const canonical = html.includes('rel="canonical"') ? '' : `<link rel="canonical" href="${url}">`;
  const tags = social({
    title, description, url, image: origin + defaultImage, imageAlt: 'BGM Digital Solutions guide mockups'
  });
  const graph = route === '/' ? [
    {
      '@type': 'Organization', '@id': organizationId, name: businessName, alternateName: brand, url: origin,
      email: supportEmail, sameAs: [linkedinUrl], contactPoint: {
        '@type': 'ContactPoint', contactType: 'customer support', telephone: whatsappNumber,
        email: supportEmail, availableLanguage: 'English', url: whatsappUrl
      }
    },
    { '@type': 'WebSite', '@id': websiteId, name: businessName, alternateName: brand, url: origin, inLanguage: 'en', publisher: { '@id': organizationId } },
    { '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description, inLanguage: 'en', isPartOf: { '@id': websiteId }, publisher: { '@id': organizationId } }
  ] : [{
    '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description, inLanguage: 'en',
    isPartOf: { '@id': websiteId }, publisher: { '@id': organizationId }
  }];
  return html.replace('</head>', () => `\n${canonical}\n${tags}\n${structuredData(graph)}\n</head>`);
}

function renderProductPage(html, product) {
  if (!product || !publishedProduct(product)) {
    return html.replace('</head>', '<meta name="robots" content="noindex"></head>');
  }
  const url = productURL(product.id);
  const title = product.name + ' | ' + brand;
  const description = product.short.trim() || product.description.trim() || product.category + ' from ' + brand;
  const cover = sharingImages.get(product.id);
  const image = origin + (cover || defaultImage);
  const imageAlt = cover ? product.name + ' illustrative mockup' : 'BGM Digital Solutions guide mockups';
  const offers = product.paymentEnabled ? Object.entries(product.amounts).map(([currency, amount]) => ({
    '@type': 'Offer', url, price: (amount / 100).toFixed(2), priceCurrency: currency,
    availability: 'https://schema.org/InStock'
  })) : [];
  const features = Array.isArray(product.features) ? product.features.filter(feature => typeof feature === 'string' && feature.trim()) : [];
  const questions = [
    { question: `What does ${product.name} do?`, answer: description },
    { question: `Who is ${product.name} for?`, answer: `This resource is listed under ${product.category}. Review the product description and contents to decide whether it fits your needs.` },
    { question: `Does ${product.name} work offline?`, answer: 'Offline use depends on the specific product and is stated in its verified product details where applicable. Contact BGM before purchase if you need to confirm your setup.' },
    { question: `Which software versions does ${product.name} support?`, answer: 'Compatibility details are shown in the product information where specified. Please contact BGM before purchase if you need to confirm a particular version.' },
    { question: `How is ${product.name} delivered?`, answer: 'After payment is confirmed, download buttons appear on the BGM confirmation page. Keep that page open in the same browser; download links last 10 minutes. Automatic access emails are currently unavailable.' },
    { question: `Can ${product.name} be customized?`, answer: 'Custom service work is discussed separately. Contact BGM to ask whether a tailored version can be provided.' },
    { question: `How can I get help with ${product.name}?`, answer: `Contact BGM at ${supportEmail} or through WhatsApp at +234 903 192 1294. For purchase support, include your payment reference and checkout email. Never send card details, passwords, or private download links.` }
  ];
  if (product.paymentEnabled && Object.keys(product.amounts || {}).length) {
    questions.splice(3, 0, { question: `Is ${product.name} a one-time purchase?`, answer: 'The displayed product price is charged once at checkout; the BGM digital-product storefront does not use recurring subscriptions.' });
    questions.splice(3, 0, { question: `What currencies are available for ${product.name}?`, answer: `The current product listing provides online checkout in ${Object.keys(product.amounts).join(' and ')}. Available payment methods depend on Paystack and your location.` });
  } else {
    questions.splice(3, 0, { question: `Can I buy ${product.name} online now?`, answer: 'This product is not currently available for online checkout. Contact BGM to ask about its status.' });
  }
  const graph = [{
    '@type': 'Product', name: product.name, description: product.description.trim() || description,
    url, mainEntityOfPage: { '@id': url + '#webpage' }, sku: product.id, category: product.category,
    brand: { '@id': organizationId },
    ...(cover ? { image } : {}),
    ...(features.length ? { additionalProperty: features.map(value => ({ '@type': 'PropertyValue', name: 'Feature', value })) } : {}),
    ...(offers.length ? { offers } : {})
  }, {
    '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Guides & tools', item: origin + '/' },
      { '@type': 'ListItem', position: 2, name: product.name, item: url }
    ]
  }, {
    '@type': 'FAQPage', mainEntity: questions.map(({ question, answer }) => ({
      '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer }
    }))
  }, {
    '@type': 'WebPage', '@id': url + '#webpage', url, name: title, description, inLanguage: 'en',
    isPartOf: { '@id': websiteId }, publisher: { '@id': organizationId }
  }];
  const detail = `<div data-seo-product><p class="eyebrow">${escape(product.category)}</p><h1>${escape(product.name)}</h1><p class="page-intro">${escape(description)}</p><p>${escape(product.description)}</p><p>${escape(product.price)}</p>${features.length ? `<section aria-labelledby="product-features"><h2 id="product-features">Product features</h2><ul>${features.map(feature => `<li>${escape(feature)}</li>`).join('')}</ul></section>` : ''}<section aria-labelledby="product-faq"><h2 id="product-faq">Product questions</h2>${questions.map(({ question, answer }) => `<details><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>`).join('')}<p><a href="mailto:${supportEmail}">Email BGM support</a> · <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a></p></section></div>`;
  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${escape(description)}">`)
    .replace('</head>', () => `\n<link rel="canonical" href="${escape(url)}">\n${social({ title, description, url, image, imageAlt })}\n${structuredData(graph)}\n</head>`)
    .replace('<div id="product-detail" aria-busy="true"></div>', () => `<div id="product-detail" aria-busy="true">${detail}</div>`);
}

function renderSitemap(products, solutions = []) {
  const urls = new Set([...staticPages.concat(servicePaths).map(route => origin + route), ...products.filter(publishedProduct).map(product => productURL(product.id)),
    ...solutions.filter(page => page.state === 'published').map(page => origin + page.path)]);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    [...urls].map(url => `  <url><loc>${escape(url)}</loc></url>`).join('\n') + '\n</urlset>\n';
}

module.exports = {
  staticPages, validProductId, renderStaticPage, renderProductPage, renderSitemap,
  origin, brand, organizationId, websiteId, businessName, supportEmail, whatsappUrl, linkedinUrl, escape, social, structuredData, productURL, publishedProduct, sharingImages, defaultImage
};
