'use strict';

const keywordGroups = [
  'primary', 'secondary', 'longTail', 'commercial', 'transactional',
  'informational', 'industrySpecific', 'geographic', 'relatedSearchTerms'
];

function validateKeywordRegister(register) {
  const errors = [];
  if (register?.schemaVersion !== 1 || !Array.isArray(register.records)) {
    return ['Unsupported keyword register format.'];
  }

  const ids = new Set();
  const canonicalPaths = new Set();
  for (const record of register.records) {
    if (!record.id || ids.has(record.id)) errors.push('Missing or duplicate record ID: ' + (record.id || '(empty)'));
    ids.add(record.id);
    if (!record.canonicalPath || canonicalPaths.has(record.canonicalPath)) {
      errors.push('Missing or duplicate canonical path: ' + (record.canonicalPath || '(empty)'));
    }
    canonicalPaths.add(record.canonicalPath);
    if (record.status !== 'draft' || record.approvalStatus !== 'pending') {
      errors.push('Record must remain an unapproved draft: ' + record.id);
    }
    if (record.evidence?.status !== 'unverified_suggestion' || record.evidence?.searchConsole !== 'no_product_query_evidence_in_visible_rows') {
      errors.push('Keyword evidence status is missing or misleading: ' + record.id);
    }
    for (const group of keywordGroups) {
      if (!Array.isArray(record.keywords?.[group]) || record.keywords[group].some(value => typeof value !== 'string' || !value.trim())) {
        errors.push('Keyword group ' + group + ' must contain non-empty phrases: ' + record.id);
      }
    }
    if (!record.metadataPreview?.title || !record.metadataPreview?.description) {
      errors.push('Metadata preview is incomplete: ' + record.id);
    }
    if (record.entityType === 'product' && record.canonicalPath !== '/product.html?id=' + record.productId) {
      errors.push('Product canonical does not match its stable ID: ' + record.id);
    }
    if (record.entityType === 'service' && record.canonicalPath !== '/services/' + record.serviceId + '.html') {
      errors.push('Service canonical does not match its existing route: ' + record.id);
    }
  }
  return errors;
}

function keywordOverlapWarnings(records) {
  const warnings = [];
  const primaryTargets = new Map();
  const groups = new Map();
  for (const record of records) {
    for (const phrase of record.keywords.primary) {
      const normalized = phrase.trim().toLocaleLowerCase('en');
      const matches = primaryTargets.get(normalized) || [];
      matches.push(record);
      primaryTargets.set(normalized, matches);
    }
    for (const group of record.overlapGroups) {
      const matches = groups.get(group) || [];
      matches.push(record);
      groups.set(group, matches);
    }
  }
  for (const [phrase, matches] of primaryTargets) {
    if (matches.length > 1) warnings.push({
      kind: 'duplicate_primary',
      phrase,
      records: matches.map(record => record.id)
    });
  }
  for (const [group, matches] of groups) {
    if (matches.length > 1) warnings.push({
      kind: 'review_related_targets',
      group,
      records: matches.map(record => record.id),
      note: 'Related products may share search intent; review the canonical landing page and internal links.'
    });
  }
  return warnings;
}

module.exports = { validateKeywordRegister, keywordOverlapWarnings };
