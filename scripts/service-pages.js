'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { packages, topics } = require('../config/service-offerings.json');
const { organizationId, websiteId } = require('../lib/seo');

const origin = 'https://www.bgmsolutions.site';
const indexPath = path.join(__dirname, '../index.html');
const href = topic => '/services/' + topic.id + '.html';
const escape = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]);
const quote = (id, intent = '') => '/services.html?' + new URLSearchParams({ service: id, ...(intent && { intent }) }) + '#quote';
const whatsapp = 'https://wa.me/2349031921294?text=Hello%20BGM%2C%20I%20would%20like%20to%20discuss%20a%20custom%20workflow.';
const email = 'mailto:bgmsolutionsdigital@gmail.com?subject=Custom%20workflow%20enquiry';
const enquiryLinks = '<a class="text-link" href="' + whatsapp + '" data-service-event="whatsapp_enquiry_clicked" target="_blank" rel="noopener noreferrer">WhatsApp enquiry ↗</a>' +
  '<a class="text-link" href="' + email + '">Email enquiry</a>';
const packageById = Object.fromEntries(packages.map(item => [item.id, item]));
const contact = '<section class="service-brief"><h2>Discuss your workflow</h2><p>Describe one process and the output you need. BGM reviews fit, scope, compatibility and timing before issuing a written quotation.</p><div class="service-actions">' + enquiryLinks + '</div></section>';

function action(text, url, event, id, primary) {
  return '<a class="btn' + (primary ? ' primary' : '') + '" href="' + escape(url) + '"' +
    (event ? ' data-service-event="' + event + '" data-service-id="' + id + '"' : '') + '>' + escape(text) + '</a>';
}

function shell(home, title, description, url, schema, content, serviceId) {
  const header = home.match(/<header class="site-header">[\s\S]*?<\/header>/)?.[0];
  const footer = home.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
  if (!header || !footer) throw Error('Shared storefront header or footer missing');
  return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + escape(title) + ' | BGM Digital Solutions</title><meta name="description" content="' + escape(description) + '">' +
    '<link rel="canonical" href="' + origin + url + '"><meta property="og:title" content="' + escape(title) + '">' +
    '<meta property="og:description" content="' + escape(description) + '"><meta property="og:url" content="' + origin + url + '">' +
    '<link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/services.css">' +
    '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@graph': schema }).replace(/</g, '\\u003c') + '</script>' +
    '<script defer src="/site.js"></script><script defer src="/services.js"></script>' +
    '</head><body data-service-page="' + serviceId + '"><a class="service-skip" href="#main">Skip to content</a>' +
    header.replace(/href="support\.html"/g, 'href="/support.html"') + '<main id="main" class="service-page">' + content +
    '</main>' + footer.replace(/href="(support|payment-success)\.html/g, 'href="/$1.html') + '</body></html>\n';
}

function startingPrice(item) {
  return '₦' + item.ngn.toLocaleString('en-NG') + ' / US$' + item.usd.toLocaleString('en-US');
}

function price(item, draft) {
  if (!draft) return '<p class="service-price">Price by quotation</p>';
  return '<p class="service-price">Draft from ' + startingPrice(item) + ' <small>Pending approval</small></p>';
}

function formMarkup() {
  const controls = [
    ['name', 'Name', 'text', 100, true, 'name'], ['business','Business or organization','text',140,true,'organization'],
    ['email','Email','email',254,true,'email'], ['country','Country','text',80,true,'country-name'],
    ['businessType','Business type','text',120,false], ['productInterest','Product of interest','text',160,false],
    ['industry','Industry','text',120,true], ['software','Existing software','text',160,false],
    ['customization','Customization requirements','textarea',500,false],
    ['problem','Current business problem','textarea',800,true], ['result','Expected result','textarea',800,true],
    ['volume','Transaction volume','text',100,false], ['date','Preferred delivery date','date'],
    ['budget','Estimated budget and currency','text',100,false]
  ];
  const fields = controls.map(([id,label,type,max,required,autocomplete]) => {
    const attributes = ' name="' + id + '"' + (max ? ' maxlength="' + max + '"' : '') +
      (required ? ' required' : '') + (autocomplete ? ' autocomplete="' + autocomplete + '"' : '');
    return '<label' + (type === 'textarea' ? ' class="service-wide"' : '') + '>' + label + (required ? ' <span aria-hidden="true">*</span>' : '') +
      (type === 'textarea' ? '<textarea rows="3"' + attributes + '></textarea>' : '<input type="' + type + '"' + attributes + '>') + '</label>';
  });
  const service = '<label>Required service <span aria-hidden="true">*</span><select name="service" required><option value="">Choose a service</option>' +
    packages.map(item => '<option value="' + item.id + '">' + escape(item.name) + '</option>').join('') +
    '<option value="other">Other, including training and consulting</option></select></label>';
  fields.splice(7, 0, service, '<label>What would you like?<select name="intent"><option value="quote">A quotation</option><option value="demo">A demonstration</option></select></label>',
    '<label>Preferred contact method <select name="contactMethod"><option value="email">Email</option><option value="whatsapp">WhatsApp</option></select></label>');
  return '<section id="quote" class="service-brief" aria-labelledby="quote-title"><h2 id="quote-title">Request a quote or demonstration</h2>' +
    '<p id="quote-help">Fields marked * are required. Describe the workflow in general terms. Leave out financial records, passwords and customer details. The form prepares a brief on this device for you to share.</p>' +
    '<form id="quote-form" method="post" aria-describedby="quote-help"><div class="service-fields">' + fields.join('') + '</div>' +
    '<label class="service-consent"><input type="checkbox" name="consent" required> I agree that BGM may contact me about this enquiry if I share the brief.</label>' +
    '<button class="btn primary" type="submit" disabled>Prepare enquiry brief</button><noscript><p>Enable JavaScript to prepare a brief, or use the contact links below.</p></noscript></form>' +
    '<p id="quote-status" role="status"></p><div id="quote-output" hidden><label>Prepared brief<textarea id="quote-brief" readonly rows="10"></textarea></label>' +
    '<div class="service-actions"><button class="btn" id="save-brief" type="button">Download brief</button><a class="text-link" id="share-brief" href="mailto:bgmsolutionsdigital@gmail.com?subject=Custom%20workflow%20enquiry">Share prepared brief</a></div></div></section>';
}

function generate({ draft = false } = {}) {
  const home = fs.readFileSync(indexPath, 'utf8');
  const routes = new Map();
  const cards = packages.map(item => '<article class="service-card"><h3>' + escape(item.name) + '</h3>' + price(item, draft) +
    '<p>' + escape(item.problem) + '</p><dl><dt>Deliverables</dt><dd>' + escape(item.deliverables) +
    '</dd><dt>Scope and compatibility</dt><dd>' + escape(item.scope) + '</dd></dl>' +
    action('Request a quote', quote(item.id), 'service_package_selected', item.id, true) + '</article>').join('');
  const topicLinks = topics.map(topic => '<li><a href="' + href(topic) + '">' + escape(topic.title) + '</a></li>').join('');
  const heading = 'Custom automation services';
  const overview = '<section class="service-hero"><p class="eyebrow">BGM CUSTOM SERVICES</p><h1>' + heading + '</h1>' +
    '<p>Get help turning recurring spreadsheet work, document preparation and financial checks into a clearer process.</p>' +
    '<div class="service-actions">' + action('Request a quote', '#quote', '', '', true) +
    action('Request a demonstration', '/services.html?intent=demo#quote', 'demonstration_requested', 'overview') + '</div></section>' +
    '<section class="service-section"><h2>Service packages</h2><p>Each project starts with the workflow, the software you use and an agreed sample output.</p>' +
    '<div class="service-cards">' + cards + '</div></section>' +
    '<section class="service-section"><h2>Explore a workflow</h2><ul class="service-topics">' + topicLinks + '</ul></section>' + contact + formMarkup();
  routes.set('services.html', shell(home, heading, 'Explore Excel automation, branded PDF workflows and custom tools. Prepare a quotation brief for your business or institution.', '/services.html',
    [{ '@type':'CollectionPage','@id':origin+'/services.html#webpage',name:heading,url:origin+'/services.html',inLanguage:'en',isPartOf:{'@id':websiteId},publisher:{'@id':organizationId},
      mainEntity:{ '@type':'ItemList',itemListElement:topics.map((topic,index)=>({ '@type':'ListItem',position:index+1,url:origin+href(topic),name:topic.title })) } }], overview, 'overview'));
  for (const topic of topics) {
    const item = packageById[topic.packageId];
    const sample = topic.sample ? '<section class="service-brief"><h2>Sample output</h2><p>' + escape(topic.sampleLabel) + '.</p>' +
      action('View sample output', topic.sample, 'sample_output_viewed', topic.id) + '</section>' : '';
    const detail = '<section class="service-hero"><a class="text-link" href="/services.html">← All custom services</a><h1>' + escape(topic.title) +
      '</h1><p>' + escape(topic.description) + '</p><div class="service-actions">' +
      action('Request a quote',quote(item.id),'service_package_selected',item.id,true) +
      action('Request a demonstration',quote(item.id,'demo'),'demonstration_requested',topic.id) + '</div></section>' +
      '<section class="service-brief"><h2>' + escape(item.name) + '</h2>' + price(item, draft) + '<p>' + escape(item.deliverables) + '</p><p>' +
      escape(item.scope) + '</p></section>' + sample +
      '<section class="service-brief"><h2>Ready-made option</h2><p>See what is included and check the compatibility before buying.</p><a class="text-link" href="/product.html?id=' +
      escape(topic.productId) + '">' + escape(topic.productName) + ' →</a></section>' + contact;
    routes.set(href(topic).slice(1), shell(home, topic.title, topic.description, href(topic),
      [{ '@type':'Service',name:topic.title,serviceType:topic.title,
        description:topic.description,url:origin+href(topic),provider:{'@id':organizationId} },
       { '@type':'WebPage','@id':origin+href(topic)+'#webpage',name:topic.title,description:topic.description,url:origin+href(topic),inLanguage:'en',isPartOf:{'@id':websiteId},publisher:{'@id':organizationId} }],
      detail, topic.id));
  }
  return routes;
}

module.exports = { generate };
