'use strict';

const CONTENT_TYPES = [
  'product_description', 'seo_title', 'meta_description', 'product_faq', 'comparison_article',
  'problem_solution_article', 'product_tutorial', 'industry_landing_page', 'buying_guide',
  'educational_article', 'internal_link_recommendation', 'social_media_draft', 'email_marketing_draft'
];
const SEARCH_INTENTS = ['informational', 'commercial', 'transactional', 'navigational'];
const FACT_STATES = ['unverified', 'verified', 'needs_review'];
const APPROVAL_STATES = ['research', 'draft', 'in_review', 'approved', 'archived'];
const ARTICLE_TYPES = new Set(['comparison_article', 'problem_solution_article', 'product_tutorial', 'industry_landing_page', 'buying_guide', 'educational_article']);
const KEYWORD_REPEAT_RATIO = 0.05;
const MINIMUM_DRAFT_WORDS = 30;
const REVIEW_DRAFT_WORDS = 100;

function normalized(value) { return String(value || '').toLocaleLowerCase('en').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
function words(value) { return String(value || '').trim().split(/\s+/u).filter(Boolean); }
function hasClaim(text) { return /\b(?:guaranteed|best|number\s*1|#\s*1|top[- ]rated|five[- ]star|5[- ]star|100\s*%|risk[- ]free|certified|award[- ]winning)\b/i.test(text); }

function validateSeoContent(item, { product = null, items = [], products = [], knownRoutes = [] } = {}) {
  const blocking = [], warnings = [];
  const add = (list, code, message) => list.push({ code, message });
  const required = ['title', 'contentType', 'targetAudience', 'primaryKeyword', 'searchIntent', 'draftContent', 'seoTitle', 'metaDescription'];
  for (const key of required) if (typeof item[key] !== 'string' || !item[key].trim()) add(blocking, 'required_field', `Complete ${key.replace(/[A-Z]/g, letter => ' ' + letter.toLowerCase())}.`);
  if (!CONTENT_TYPES.includes(item.contentType)) add(blocking, 'content_type', 'Choose a supported content type.');
  if (!SEARCH_INTENTS.includes(item.searchIntent)) add(blocking, 'search_intent', 'Choose a supported search intent.');
  if (!FACT_STATES.includes(item.factVerificationStatus)) add(blocking, 'fact_status', 'Choose a factual verification status.');
  if (!APPROVAL_STATES.includes(item.approvalStatus || 'draft')) add(blocking, 'approval_status', 'Choose a supported approval status.');
  if (String(item.draftContent || '').length > 20000) add(blocking, 'content_too_long', 'Draft content must be 20,000 characters or less.');

  const sourceReferences = Array.isArray(item.sourceReferences) ? item.sourceReferences : [];
  for (const source of sourceReferences) {
    try {
      const url = new URL(source);
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('invalid');
    } catch { add(blocking, 'invalid_source', 'Every source reference must be a valid web URL.'); break; }
  }
  if (!sourceReferences.length) add(blocking, 'sources_missing', 'Add at least one source reference before approval.');
  if (item.factVerificationStatus !== 'verified') add(blocking, 'facts_unverified', 'Mark product and business facts as verified before approval.');
  if (item.productId && !products.some(candidate => candidate.id === item.productId)) add(blocking, 'product_unavailable', 'The selected product is not in the published catalogue.');

  const body = String(item.draftContent || '');
  if (hasClaim(body)) add(blocking, 'unsupported_claim', 'Remove or provide evidence for absolute claims, ratings, certifications or guarantees.');
  if (/\b(?:testimonial|customer review|customers say|rated\s+[1-5]|five[- ]star|5[- ]star)\b/i.test(body)) add(warnings, 'testimonial_review', 'Confirm any testimonial or review is authentic, authorized and accurately attributed.');
  const bodyWords = words(body);
  if (bodyWords.length < MINIMUM_DRAFT_WORDS) add(blocking, 'low_value_content', `Draft needs at least ${MINIMUM_DRAFT_WORDS} words for review.`);
  else if (ARTICLE_TYPES.has(item.contentType) && bodyWords.length < REVIEW_DRAFT_WORDS) add(warnings, 'thin_content', `This article is under ${REVIEW_DRAFT_WORDS} words; review whether it answers the topic fully.`);

  const keyword = normalized(item.primaryKeyword);
  if (keyword && bodyWords.length) {
    const phrase = new RegExp(`(?:^| )${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?= |$)`, 'giu');
    const repetitions = [...normalized(body).matchAll(phrase)].length;
    if (repetitions / bodyWords.length > KEYWORD_REPEAT_RATIO) add(warnings, 'keyword_repetition', 'Primary keyword repeats unusually often; use natural wording.');
  }

  const duplicateBody = normalized(body);
  const duplicate = [...items, ...products].some(candidate => {
    if (candidate.id === item.id) return false;
    return [candidate.draftContent, candidate.description, candidate.short].some(text => duplicateBody && duplicateBody === normalized(text));
  });
  if (duplicate) add(blocking, 'duplicate_content', 'This draft duplicates an existing draft or published product description.');

  if (product && body) {
    const explicitPrices = [...body.matchAll(/(?:NGN|N|₦|USD|US\$|EUR|GBP)\s?([\d,]+(?:\.\d{1,2})?)/gi)];
    for (const [, rawAmount] of explicitPrices) {
      const amount = Number(rawAmount.replaceAll(',', ''));
      const currencyMatch = body.match(/(?:NGN|N|₦|USD|US\$|EUR|GBP)\s?[\d,]+(?:\.\d{1,2})?/i)?.[0] || '';
      const currency = /^(?:N|₦|NGN)/i.test(currencyMatch) ? 'NGN' : currencyMatch.toUpperCase().replace('US$', 'USD');
      if (!Number.isFinite(amount) || !Object.hasOwn(product.amounts || {}, currency) || product.amounts[currency] / 100 !== amount) {
        add(blocking, 'price_mismatch', 'A stated price or currency does not match the published product catalogue.');
        break;
      }
    }
  }

  const overlap = items.some(candidate => candidate.id !== item.id && normalized(candidate.primaryKeyword) === keyword && keyword);
  if (overlap) add(warnings, 'keyword_overlap', 'Another content item targets the same primary keyword; review the canonical target.');

  const urls = [...body.matchAll(/https?:\/\/[^\s)<>"']+|(?<![\w:])\/[A-Za-z0-9][A-Za-z0-9._~!$&'()*+,;=:@%/?#-]*/gi)];
  for (const match of urls) {
    try {
      const link = new URL(match[0].replace(/[.,;]+$/, ''), 'https://www.bgmsolutions.site');
      if (['bgmsolutions.site', 'www.bgmsolutions.site'].includes(link.hostname)) {
        if (link.pathname === '/product.html') {
        const id = link.searchParams.get('id');
        if (!products.some(candidate => candidate.id === id)) add(blocking, 'broken_product_link', 'An internal product link does not match a published product.');
        } else if (!knownRoutes.includes(link.pathname)) add(blocking, 'broken_internal_link', 'An internal link does not match a known public page.');
      } else add(warnings, 'external_link_unverified', 'External links need a human link check before approval.');
    } catch { add(blocking, 'invalid_link', 'A link in the draft is malformed.'); }
  }
  return { blocking, warnings, checkedAt: new Date().toISOString() };
}

function publicationReadiness(item, report) {
  return item.approvalStatus === 'approved' && item.factVerificationStatus === 'verified' && report.blocking.length === 0;
}

module.exports = { CONTENT_TYPES, SEARCH_INTENTS, FACT_STATES, APPROVAL_STATES, validateSeoContent, publicationReadiness };
