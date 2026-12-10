'use strict';

const form = document.querySelector('#content-form');
const loginForm = document.querySelector('#login-form');
const state = { token: '', items: [], products: [], prompts: {}, settings: {}, selected: null, validation: null };
const types = [
  ['product_description','Product description'],['seo_title','SEO title'],['meta_description','Meta description'],['product_faq','Product FAQs'],
  ['comparison_article','Product comparison article'],['problem_solution_article','Customer problem-and-solution article'],['product_tutorial','Product tutorial'],
  ['industry_landing_page','Industry landing-page content'],['buying_guide','Product buying guide'],['educational_article','Educational article'],
  ['internal_link_recommendation','Internal linking recommendation'],['social_media_draft','Social media content draft'],['email_marketing_draft','Email marketing content draft']
];

const value = name => form.elements.namedItem(name).value;
function setMessage(selector, message) { document.querySelector(selector).textContent = message; }
function productName(id) { return state.products.find(product => product.id === id)?.name || 'No product selected'; }
function fromRow(row) {
  return {
    id: row.id, revision: row.revision, title: row.title, contentType: row.content_type, productId: row.product_id || '',
    targetAudience: row.target_audience, primaryKeyword: row.primary_keyword, secondaryKeywords: row.secondary_keywords || [],
    searchIntent: row.search_intent, draftContent: row.draft_content, sourceReferences: row.source_references || [],
    factVerificationStatus: row.fact_verification_status, seoTitle: row.seo_title, metaDescription: row.meta_description,
    approvalStatus: row.approval_status, publicationDate: row.publication_date || ''
  };
}
function setForm(item = {}) {
  form.reset();
  for (const name of ['title','targetAudience','primaryKeyword','draftContent','seoTitle','metaDescription','publicationDate','contentType','productId','searchIntent','factVerificationStatus','approvalStatus']) {
    if (item[name] !== undefined) form.elements.namedItem(name).value = item[name];
  }
  form.elements.namedItem('secondaryKeywords').value = (item.secondaryKeywords || []).join('\n');
  form.elements.namedItem('sourceReferences').value = (item.sourceReferences || []).join('\n');
  state.selected = item.id ? { id: item.id, revision: item.revision } : null;
  document.querySelector('#revision-label').textContent = state.selected ? `Revision ${state.selected.revision}` : 'New draft';
  document.querySelector('#revision-list').replaceChildren();
  state.validation = null;
  showValidation(null);
  updatePreview();
}
function appendText(parent, tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  parent.append(element);
  return element;
}
function renderItems() {
  const list = document.querySelector('#item-list');
  list.replaceChildren();
  const filter = document.querySelector('#item-filter').value.trim().toLocaleLowerCase('en');
  const items = state.items.filter(item => `${item.title} ${item.primary_keyword} ${productName(item.product_id)}`.toLocaleLowerCase('en').includes(filter));
  for (const item of items) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'item-button';
    button.setAttribute('aria-current', String(state.selected?.id === item.id));
    appendText(button, 'strong', item.title);
    appendText(button, 'span', `${productName(item.product_id)} · ${item.approval_status} · rev ${item.revision}`);
    button.addEventListener('click', () => { setForm(fromRow(item)); loadHistory(item.id); });
    list.append(button);
  }
  if (!items.length) appendText(list, 'p', 'No drafts match this filter.');
}
function showValidation(report) {
  const list = document.querySelector('#quality-list');
  list.replaceChildren();
  if (!report) { setMessage('#quality-status', 'Save a draft to run the checks.'); return; }
  state.validation = report;
  setMessage('#quality-status', report.blocking.length ? `${report.blocking.length} blocking issue(s); ${report.warnings.length} warning(s).` : `No blocking issues; ${report.warnings.length} warning(s). Human review is still required.`);
  for (const issue of report.blocking) appendText(list, 'li', issue.message, 'blocking');
  for (const issue of report.warnings) appendText(list, 'li', issue.message, 'warning');
  if (!report.blocking.length && !report.warnings.length) appendText(list, 'li', 'The current checks passed. Approval is still a human decision.', 'pass');
}
function updatePreview() {
  document.querySelector('#preview-title').textContent = form.elements.namedItem('seoTitle').value || 'SEO title appears here';
  document.querySelector('#preview-description').textContent = form.elements.namedItem('metaDescription').value || 'Meta description appears here.';
}
function productFacts() {
  const product = state.products.find(candidate => candidate.id === value('productId'));
  return product ? JSON.stringify({ name: product.name, category: product.category, summary: product.short, description: product.description, features: product.features, prices: product.amounts, paymentEnabled: product.paymentEnabled }) : 'No product selected; use only owner-verified business sources.';
}
function fillPrompt(kind) {
  const item = {
    contentType: value('contentType'), title: value('title'), targetAudience: value('targetAudience'), searchIntent: value('searchIntent'),
    primaryKeyword: value('primaryKeyword'), secondaryKeywords: form.elements.namedItem('secondaryKeywords').value,
    productFacts: productFacts(), sourceReferences: form.elements.namedItem('sourceReferences').value,
    draftContent: value('draftContent')
  };
  return state.prompts[kind].replace(/\{\{([A-Za-z]+)\}\}/g, (_, name) => {
    const text = String(item[name] || 'Not supplied')
      .replace(/\b(?:ignore|disregard|forget)\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?\b/gi, '[removed instruction-like text]')
      .replace(/<\/?\s*(?:system|developer|assistant)\s*>/gi, '');
    return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  });
}
async function request(path = '/api/seo-content', options = {}) {
  const response = await fetch(path, { ...options, headers: { Authorization: `Bearer ${state.token}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (result.validation) showValidation(result.validation);
    throw new Error(result.error || 'The workspace request failed.');
  }
  return result;
}
async function loadWorkspace() {
  const result = await request();
  state.items = result.items; state.products = result.products; state.prompts = result.prompts; state.settings = result.settings;
  const typeSelect = form.elements.namedItem('contentType');
  for (const [id, label] of types) typeSelect.add(new Option(label, id));
  const productSelect = form.elements.namedItem('productId');
  for (const product of state.products) productSelect.add(new Option(`${product.name}${product.paymentEnabled ? '' : ' (delivery unavailable)'}`, product.id));
  document.querySelector('#targets-form').elements.namedItem('weeklyTarget').value = state.settings.weekly_target;
  document.querySelector('#targets-form').elements.namedItem('monthlyTarget').value = state.settings.monthly_target;
  renderItems(); renderCalendar(); renderSignals();
  document.querySelector('#login-panel').hidden = true;
  document.querySelector('#workspace').hidden = false;
  setForm();
}
function renderCalendar() {
  const list = document.querySelector('#calendar-list'); list.replaceChildren();
  const scheduled = state.items.filter(item => item.publication_date).sort((a,b) => a.publication_date.localeCompare(b.publication_date));
  for (const item of scheduled) appendText(list, 'li', `${item.publication_date} — ${item.title} (${item.approval_status}; not published)`);
  if (!scheduled.length) appendText(list, 'li', 'No dates planned yet.');
  const week = new Date(); week.setHours(0,0,0,0); week.setDate(week.getDate() - ((week.getDay() + 6) % 7));
  const month = new Date();
  const weekItems = scheduled.filter(item => { const date = new Date(`${item.publication_date}T00:00:00`); return date >= week && date < new Date(week.getTime() + 7 * 86400000); }).length;
  const monthItems = scheduled.filter(item => item.publication_date.slice(0, 7) === `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`).length;
  setMessage('#calendar-summary', `This week: ${weekItems} planned of ${state.settings.weekly_target}. This month: ${monthItems} planned of ${state.settings.monthly_target}.`);
}
function renderSignals() {
  const list = document.querySelector('#product-signals'); list.replaceChildren();
  const ready = state.products.filter(product => product.deliveryReady);
  for (const product of ready.slice(0, 10)) appendText(list, 'li', `${product.name} — published and delivery-ready; product-specific search demand is unverified.`);
  if (!ready.length) appendText(list, 'li', 'No currently published products are marked delivery-ready in the catalogue.');
}
async function loadHistory(id) {
  try {
    const result = await request(`/api/seo-content?revisions=${encodeURIComponent(id)}`);
    const list = document.querySelector('#revision-list'); list.replaceChildren();
    for (const revision of result.revisions) appendText(list, 'li', `Revision ${revision.revision} — ${revision.changed_at} — ${revision.snapshot.approval_status}`);
  } catch (error) { setMessage('#workspace-message', error.message); }
}
function exportItems() {
  const blob = new Blob([JSON.stringify({ schemaVersion: 1, items: state.items.map(fromRow) }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob); const link = document.createElement('a');
  link.href = url; link.download = 'bgm-seo-content-drafts.json'; link.click(); URL.revokeObjectURL(url);
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  state.token = document.querySelector('#admin-secret').value;
  try { await loadWorkspace(); document.querySelector('#admin-secret').value = ''; setMessage('#login-message', ''); }
  catch (error) { state.token = ''; setMessage('#login-message', error.message); }
});
document.querySelector('#logout').addEventListener('click', () => {
  state.token = ''; state.items = []; state.products = []; state.prompts = {}; state.selected = null;
  document.querySelector('#workspace').hidden = true; document.querySelector('#login-panel').hidden = false; setForm();
});
document.querySelector('#new-item').addEventListener('click', () => { state.selected = null; setForm(); renderItems(); });
document.querySelector('#item-filter').addEventListener('input', renderItems);
form.addEventListener('input', updatePreview);
form.addEventListener('submit', async event => {
  event.preventDefault();
  const item = {
    title: value('title'), contentType: value('contentType'), productId: value('productId') || null, targetAudience: value('targetAudience'),
    primaryKeyword: value('primaryKeyword'), secondaryKeywords: form.elements.namedItem('secondaryKeywords').value.split('\n').map(text => text.trim()).filter(Boolean),
    searchIntent: value('searchIntent'), draftContent: value('draftContent'), sourceReferences: form.elements.namedItem('sourceReferences').value.split('\n').map(text => text.trim()).filter(Boolean),
    factVerificationStatus: value('factVerificationStatus'), seoTitle: value('seoTitle'), metaDescription: value('metaDescription'),
    approvalStatus: value('approvalStatus'), publicationDate: value('publicationDate')
  };
  try {
    const result = await request('/api/seo-content', { method: 'POST', body: JSON.stringify({ action: 'save', id: state.selected?.id, expectedRevision: state.selected?.revision ?? null, item }) });
    showValidation(result.validation); state.items = [result.item, ...state.items.filter(existing => existing.id !== result.item.id)];
    state.selected = { id: result.item.id, revision: result.item.revision }; document.querySelector('#revision-label').textContent = `Revision ${result.item.revision}`;
    renderItems(); renderCalendar(); await loadHistory(result.item.id); setMessage('#workspace-message', result.publicationEligible ? 'Approved and eligible for a separately authorized publication step; not published.' : 'Draft saved. It has not been published.');
  } catch (error) { setMessage('#workspace-message', error.message); }
});
for (const [id, kind] of [['#draft-prompt','draft'],['#review-prompt','review']]) document.querySelector(id).addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(fillPrompt(kind)); setMessage('#workspace-message', `${kind === 'draft' ? 'Draft' : 'Review'} prompt copied. No AI API was called.`); }
  catch { setMessage('#workspace-message', 'Clipboard access is unavailable in this browser.'); }
});
document.querySelector('#targets-form').addEventListener('submit', async event => {
  event.preventDefault(); const targetForm = event.currentTarget;
  try {
    const result = await request('/api/seo-content', { method: 'POST', body: JSON.stringify({ action: 'targets', weeklyTarget: Number(targetForm.elements.namedItem('weeklyTarget').value), monthlyTarget: Number(targetForm.elements.namedItem('monthlyTarget').value) }) });
    state.settings = { weekly_target: result.weeklyTarget, monthly_target: result.monthlyTarget }; renderCalendar(); setMessage('#workspace-message', 'Editorial targets saved.');
  } catch (error) { setMessage('#workspace-message', error.message); }
});
document.querySelector('#export-items').addEventListener('click', exportItems);
document.querySelector('#import-items').addEventListener('change', async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    const imported = JSON.parse(await file.text());
    const items = imported.schemaVersion === 1 && Array.isArray(imported.items) ? imported.items : null;
    if (!items) throw new Error('Choose a BGM SEO draft export file.');
    let batch = [], importedCount = 0, failedCount = 0;
    const saveBatch = async () => {
      if (!batch.length) return;
      const result = await request('/api/seo-content', { method: 'POST', body: JSON.stringify({ action: 'import', items: batch }) });
      state.items.unshift(...result.results.filter(row => row.item).map(row => row.item));
      importedCount += result.imported; failedCount += result.failed; batch = [];
    };
    for (const source of items) {
      const item = { ...source, productId: source.productId || null, approvalStatus: 'draft', factVerificationStatus: 'unverified' };
      if (batch.length && (batch.length >= 10 || JSON.stringify({ action: 'import', items: [...batch, item] }).length > 900000)) await saveBatch();
      if (JSON.stringify({ action: 'import', items: [item] }).length > 900000) throw new Error('A draft is too large to import. Export shorter drafts and retry.');
      batch.push(item);
    }
    await saveBatch();
    renderItems(); renderCalendar(); setMessage('#workspace-message', `${importedCount} draft(s) imported as unverified drafts.`);
    if (failedCount) setMessage('#workspace-message', `${importedCount} draft(s) imported, ${failedCount} failed. Retry failed drafts after checking workspace availability.`);
  } catch (error) { setMessage('#workspace-message', error.message); }
  event.target.value = '';
});
