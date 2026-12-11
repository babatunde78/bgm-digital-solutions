'use strict';
const products = window.PRODUCTS || [];
const $ = selector => document.querySelector(selector);
const grid = $('#product-grid'), search = $('#search'), category = $('#category'), format = $('#format');
const modal = $('#modal'), checkoutModal = $('#checkout-modal');
const form = $('#checkout-form'), errorBox = $('#checkout-error'), submit = $('#checkout-submit');
let selection = null, requestVersion = 0, lastFocus, audience = 'all';
const comparison = $('#compare-products'), comparisonTable = $('#comparison-table');
const comparedIds = new Set();
const comparisonLimit = 3;
const tasks = {
  payroll: ['nigeria-small-employer-payroll'],
  stock: ['interactive-inventory-stock', 'drinks-stock-customer-book'],
  rent: ['rent-collection-owner-payout-manager', 'rental-payout-dashboard', 'rental-income-arrears-ledger', 'rent-clear'],
  schools: ['school-fee-reconciliation', 'bgm-collections-bank', 'campus-bursary-package-a', 'campus-bursary-package-b', 'campus-bursary-full-excel', 'campus-bursary-documents'],
  careers: ['remote-job-2026-2027', 'first-upwork-client', 'scholarships-abroad', 'five-guide-bundle']
};
const taskKeywords = {
  payroll: /\b(?:payroll|payslips?|pay slips?)\b/i,
  stock: /\b(?:inventory|stock (?:tracking|management|levels?|counts?|movements?|control|valuation)|track(?:ing)? stock|reorder (?:levels?|points?))\b/i,
  rent: /\b(?:rent|rental income|rental payouts?|tenants?|landlords?|short[- ]lets?)\b/i,
  schools: /\b(?:school (?:fees?|finances?|billing|accounts?)|bursar(?:y|ies|s)?|(?:student|tuition) fees?|student accounts?)\b/i,
  careers: /\b(?:career guides?|job (?:search|applications?|seekers?)|remote jobs?|upwork|scholarships?)\b/i
};
const presentations = {
  'smartquote-offline': { image: 'smartquote-offline-mockup-v2', extension: 'jpg', width: 1536, height: 1024, imageAlt: 'Illustrative BGM SmartQuote Offline for Windows product card beside a closed laptop and office tools', usdReference: 17.85, usdRateDate: '2026-12-10', usdRateSource: 'CBN NFEM weighted-average rate of NGN 1,395.29 per US dollar', format: 'Local quoting and pilot invoice software for Windows', audience: 'For small businesses that prepare quotes, pilot invoice PDFs and track payments locally.' },
  'rent-collection-owner-payout-manager': { image: 'rent-collection-owner-payout-manager-v1', usdReference: 34.87, usdRateDate: '2026-11-27', usdRateSource: 'Wise mid-market reference of NGN 1,431 per US dollar', imageAlt: 'Excel payout review and sample approved owner statement', format: 'Offline rent collection and owner payout workbook', audience: 'For property managers and letting agents who collect rent from tenants and reconcile transfers to property owners.' },
  'rental-payout-dashboard': { image: 'rental-payout-dashboard-v17', usdReference: 48.85, usdRateDate: '2026-11-26', usdRateSource: 'Wise mid-market reference of NGN 1,431 per US dollar', imageAlt: 'BGM Rental Payout Dashboard overview and approved owner statement with fictional December data', format: 'Offline short-let reconciliation dashboard', audience: 'For short-let managers who reconcile booking platform payouts against bank receipts and prepare statements for property owners.' },
  'bakery-recipe-costing': { image: 'bakery-recipe-costing', width: 1536, height: 1024, usdReference: 18.49, usdRateDate: '2026-11-14', usdRateSource: 'CEII mid-market reference (ExchangeRate-API)' },
  'training-certificate-generator': { image: 'training-certificate-generator-v1.1.0', extension: 'png', width: 1536, height: 1024, usdReference: 33.02, usdRateDate: '2026-11-18', usdRateSource: 'Approximate equivalent at CBN central reference of NGN 1,362.73/USD' },
  'social-seller-bookkeeping': { image: 'social-seller-bookkeeping', usdReference: 11.01, usdRateDate: '2026-11-18', usdRateSource: 'Approximate equivalent at CBN central reference of NGN 1,362.73/USD' },
  'client-pack-assembler': { image: 'client-pack-assembler-mockup', extension: 'png', width: 1536, height: 1024, usdReference: 18.45, usdRateDate: '2026-11-17', usdRateSource: 'CBN central reference displayed by Canjean', format: 'Local Windows PDF pack utility', audience: 'For small accounting and professional-services teams assembling repeatable client or project document packs.' },
  'drinks-stock-customer-book': { image: 'drinks-stock-customer-book-mockup-v2', extension: 'jpg', width: 1200, height: 800, usdReference: 9.24, usdRateDate: '2026-11-15', usdRateSource: 'CEII USD/NGN mid-market reference', format: 'Beverage stock & customer credit · Excel', audience: 'For Nigerian beverage wholesalers tracking stock, customer balances and returnable bottles or crates.' },
  'aluminium-job-costing': { image: 'aluminium-job-costing', width: 1536, height: 1024, usdReference: 18.49, usdRateDate: '2026-11-14', usdRateSource: 'CEII mid-market reference (ExchangeRate-API)', format: 'Fabricator costing and quotations - Excel', audience: 'For small Nigerian aluminium window and door workshops connecting measurements, quote versions, variations and actual job costs.' },
  'school-fee-reconciliation': { image: 'school-fee-reconciliation', usdReference: 39.72, usdRateDate: '2026-12-04', usdRateSource: 'CBN displayed USD exchange rate of NGN 1,384.56 per US dollar', format: 'School fee reconciliation - Excel', audience: 'For Nigerian private-school proprietors and bursars allocating family payments across siblings, charges and terms.' },
  'paint-job-ledger': { image: 'paint-job-ledger-mockup', extension: 'png', width: 1536, height: 1024, usdReference: 29, format: 'Painting estimates & cost tracking · Excel', audience: 'For small residential painting contractors estimating measured surfaces and reviewing actual job costs.' },
  'rent-clear': { image: 'rent-clear-mockup', extension: 'png', width: 1536, height: 1024, usdReference: 29, format: 'Rental payment ledger · Excel', audience: 'For landlords managing 1–20 units with partial, irregular, monthly, quarterly or annual rent payments.' },
  'rental-income-arrears-ledger': { image: 'rental-income-arrears-ledger-mockup-v2', extension: 'jpg', width: 1200, height: 800, usdReference: 9.30, usdRateDate: '2026-11-15', usdRateSource: 'Public USD/NGN exchange-rate reference', format: 'Rent, arrears & property ledger · Excel', audience: 'For small Nigerian landlords and property managers tracking rent schedules, service charges, deposits and owner payouts.' },
  'furniture-quote-invoice': { image: 'furniture-quote-invoice-mockup', extension: 'png', width: 1536, height: 1024, usdReference: 14.82, usdRateDate: '2026-11-17', usdRateSource: 'ForexInvestors indicative USD/NGN reference', format: 'Furniture costing & quotations · Excel', audience: 'For small Nigerian furniture workshops connecting editable job costs, quote revisions and staged invoices.' },
  '500-business-prompts': { image: 'business-prompts', usdReference: 9, format: 'Business resource', audience: 'For business owners planning, marketing and running their business.' },
  'ai-side-hustles': { image: 'ai-side-hustles', usdReference: 15, format: 'Business guide', audience: 'For people exploring and validating an AI-assisted service offer.' },
  'remote-job-2026-2027': { image: 'remote-jobs', usdReference: 12, format: 'Career guide', audience: 'For job seekers preparing applications and screening remote opportunities.' },
  'scholarships-abroad': { image: 'scholarships', usdReference: 15, format: 'Education guide', audience: 'For applicants researching funding and preparing scholarship applications.' },
  'first-upwork-client': { image: 'upwork', usdReference: 12, format: 'Career guide', audience: 'For skilled beginners preparing a portfolio and applying for Upwork projects.' },
  'five-guide-bundle': { image: 'five-guide-bundle', usdReference: 39, format: 'Guide collection', audience: 'For readers who want the five BGM guides in one purchase.' },
  'bgm-collections-bank': { image: 'collections-bank', usdReference: 40.75, format: 'Excel toolkit', audience: 'For university bursaries and treasury teams reconciling collection records.' },
  'campus-bursary-package-a': { image: 'campus-bursary-a', format: 'Student revenue & treasury · Excel', audience: 'For student-accounts and treasury teams that need traceable schedules from fee billing through receipt allocation and settlement review.' },
  'campus-bursary-package-b': { image: 'campus-bursary-b', format: 'Budget & expenditure control · Excel', audience: 'For bursary teams reviewing budgets, commitments, supplier bills, payments, advances and actual expenditure.' },
  'campus-bursary-full-excel': { image: 'campus-bursary-full-excel', format: 'Full bursary suite · Excel', audience: 'For institutions that want both operational packages plus manual ledger and control-account review schedules.' },
  'campus-bursary-documents': { image: 'campus-documents-pdf-mockup-v0.1.1', extension: 'png', imageFit: 'contain', width: 1102, height: 1378, usdReference: 148.11, usdRateDate: '2026-11-10', usdRateSource: 'CBN central rate', format: 'Offline Windows document software', audience: 'A focused offline Windows tool for receipts, student statements and payment vouchers; separate from the broader Campus Excel suites.' },
  'batch-and-balance': { image: 'batch-and-balance', usdReference: 16.57, usdRateDate: '2026-11-11', usdRateSource: 'CBN central rate', format: 'Excel costing toolkit', audience: 'For custom cake sellers and small home bakeries already fulfilling paid orders.' },
  'contractor-cash-flow-planner': { image: 'contractor-cash-flow-planner-mockup', extension: 'jpg', width: 1200, height: 800, usdReference: 11.05, usdRateDate: '2026-11-17', usdRateSource: 'Proshare daily NAFEM rate (FMDQ source)', format: '13-week project cash forecast · Excel', audience: 'For small Nigerian installation and construction businesses planning cash between customer milestones and project costs.' },
  'budget-cashflow-planning': { image: 'budget-cashflow-planning-v1.0.0', extension: 'png', width: 1536, height: 1024, usdReference: 11.14, usdRateDate: '2026-10-30', usdRateSource: 'Approximate equivalent at the latest reported CBN NFEM reference rate of NGN 1,346.2565 per US dollar', imageAlt: 'Illustrative BGM digital workbook thumbnail with fictional budget dashboard figures', format: 'Macro-free budgeting and cashflow workbook · Excel', audience: 'For Nigerian small businesses and owner-managers who plan budgets, record transactions and review monthly cashflow.' },
  'sales-settlement-reconciler': { image: 'sales-settlement-reconciler-mockup', extension: 'png', width: 1536, height: 1024, usdReference: 11.07, usdRateDate: '2026-11-17', usdRateSource: 'CBN central reference, displayed by Canjean', format: 'Local Windows reconciliation utility', audience: 'For accountants comparing sales registers against bank or payment-settlement exports.' },
  'sales-to-bank-reconciliation-assistant': { image: 'sales-to-bank-reconciliation-assistant-mockup', extension: 'png', width: 1536, height: 1024, imageAlt: 'Illustrative Excel workbook mockup showing settlement reconciliation dashboard and batch review', usdReference: 25.28, usdRateDate: '2026-12-03', usdRateSource: 'CBN NFEM closing reference of NGN 1,384.56 per US dollar', format: 'Offline sales, processor and bank reconciliation workbook · Excel', audience: 'For SMEs, retailers and accountants reviewing sales through processor payouts and bank credits.' },
  'herbal-plant-research-workbook': { image: 'herbal-plant-research-workbook-dashboard', extension: 'png', width: 2424, height: 1003, imageAlt: 'Research dashboard preview from the fictional-data Excel workbook', usdReference: 25.33, usdRateDate: '2026-12-02', usdRateSource: 'CBN NFEM closing rate of NGN 1,381.54 per US dollar', format: 'Ethnobotanical research records and evidence dashboard · Excel', audience: 'For university researchers, postgraduate students, pharmacognosists, ethnobotanists and natural-product research teams.' },
  'nigeria-small-employer-payroll': { image: 'nigeria-small-employer-payroll-mockup-v1.1', extension: 'webp', imageFit: 'contain', width: 1448, height: 1086, imageAlt: 'Fictional payroll dashboard and individual payslip from the Excel workbook', usdReference: 18.09, usdRateDate: '2026-12-01', usdRateSource: 'reported Nigerian FX market close of ₦1,382 per US dollar', format: 'Offline payroll and payslips · Excel', audience: 'For small Nigerian employers organising monthly payroll and reviewed deductions before professional sign-off.' },
  'interactive-inventory-stock': { image: 'interactive-inventory-stock-mockup-v1', extension: 'webp', imageFit: 'contain', width: 1448, height: 1086, imageAlt: 'Inventory Excel dashboard with fictional stock, valuation and reorder figures', usdReference: 14.47, usdRateDate: '2026-12-01', usdRateSource: 'reported Nigerian FX market close of ₦1,382 per US dollar', format: 'Offline inventory and reorder management · Excel', audience: 'For small businesses tracking stock movements and reorder needs across locations.' },
  'interactive-sales-business-performance-tracker': { image: 'interactive-sales-business-performance-tracker-dashboard', extension: 'png', width: 1545, height: 870, imageAlt: 'Actual workbook dashboard with fictional sales, gross profit, monthly trend, filters and review flags', audience: 'For small businesses, retailers, distributors, service firms and owner-managers reviewing sales and gross profit.', format: 'Macro-free sales and business performance workbook · Excel', usdReference: 10.87, usdRateDate: '2026-12-02', usdRateSource: 'CBN NAFEM selling reference reported by ForexNaira: ₦1,380.55 per US dollar on 2 December 2026' },
  'questionnaire-data-checking': { image: 'questionnaire-data-checking-mockup-v1', extension: 'png', width: 1536, height: 1024, format: 'Research data checking · Excel + offline browser companion', audience: 'For first-time student researchers preparing rectangular questionnaire datasets.', usdReference: 10.8, usdRateDate: '2026-11-20', usdRateSource: 'CBN central reference' },
  'questionnaire-research-design-alignment': { image: 'questionnaire-research-design-alignment-mockup', width: 1536, height: 1024, imageAlt: 'Illustrative mockup of the Questionnaire Research Design Alignment Pack cover and printable worksheets', usdReference: 5.38, usdRateDate: '2026-11-23', usdRateSource: 'reported Nigerian Foreign Exchange Market closing rate of ₦1,394.01 per US dollar', format: 'Editable DOCX, printable A4 PDF and offline planning dashboard', audience: 'For students planning their first questionnaire-based study.' },
  'questionnaire-scale-scoring': { image: 'questionnaire-scale-scoring-dashboard', width: 1536, height: 1024, imageAlt: 'Excel dashboard showing scale results for a fictional questionnaire', usdReference: 10.76, usdRateDate: '2026-11-24', usdRateSource: 'CBN central USD/NGN reference', format: 'Macro-free offline Excel workbook', audience: 'For researchers who have a documented questionnaire scoring specification.' },
  'interactive-customer-sales-order-receivables': { image: 'interactive-customer-sales-order-receivables-v1', extension: 'png', width: 1456, height: 1024, imageAlt: 'Illustrative Excel product mockup showing a customer-to-cash workflow with a dated approximate USD reference', usdReference: 14.45, usdRateDate: '2026-12-02', usdRateSource: 'reported CBN NFEM closing rate of NGN 1,384 per US dollar', format: 'Customer, sales order and receivables system · Excel', audience: 'For small wholesalers, distributors, service providers and sellers managing customer records, orders and receivables.' },
  'nursing-mathematics-mastery': { image: 'nursing-mathematics-mastery-mockup-v2', extension: 'jpg', width: 1536, height: 1536, imageAlt: 'Illustrative printed cover mockup for the Nursing Mathematics and Dosage Calculation Mastery Centre Excel learning suite', usdReference: 17.92, usdRateDate: '2026-12-10', usdRateSource: 'CBN NFEM weighted-average rate of NGN 1,395.29 per US dollar', format: 'Offline nursing mathematics learning suite · Excel', audience: 'For nursing students and educators practising mathematics in fictional educational scenarios.' },
  'nursing-research-biostatistics-assistant': { image: 'research-biostatistics-mockup-v0.1.5', extension: 'jpg', width: 1536, height: 1024, imageAlt: 'Illustrative BGM Nursing Research and Biostatistics Assistant product card beside a closed laptop and blank chart axes', usdReference: 10.75, usdRateDate: '2026-12-10', usdRateSource: 'CBN NFEM weighted-average rate of NGN 1,395.29 per US dollar', format: 'Offline Windows research and biostatistics app with Excel companion', audience: 'For nursing and healthcare students, tutors and researchers working with local research datasets.' }
};
const campusDashboardPreviews = {
  'campus-bursary-documents': ['campus-documents-dashboard.jpg', 'Document work queue'],
  'campus-bursary-package-a': ['campus-package-a-dashboard.jpg', 'Collections and reconciliation'],
  'campus-bursary-package-b': ['campus-package-b-dashboard.jpg', 'Budget and payment control'],
  'campus-bursary-full-excel': ['campus-full-excel-dashboard.jpg', 'Bursar’s overview and ledger control checks']
};
const isCampusWorkbook = id => Object.hasOwn(campusDashboardPreviews, id) && id !== 'campus-bursary-documents';
const productSamples = {
  'campus-bursary-documents': [
    ['Download sample receipt (PDF)', 'assets/campus-documents-samples/receipt.pdf'],
    ['Download sample student statement (PDF)', 'assets/campus-documents-samples/statement.pdf'],
    ['Download sample payment voucher (PDF)', 'assets/campus-documents-samples/voucher.pdf']
  ],
  'rent-collection-owner-payout-manager': [
    ['View sample owner statement', 'rent-owner-statement-sample.html']
  ]
};

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function button(text, action, className) {
  const element = node('button', text, className); element.type = 'button';
  element.addEventListener('click', action); return element;
}
function enquiry(product, className) {
  const link = node('a', 'Ask about this resource ↗', className);
  link.href = 'https://wa.me/2349031921294?text=' + encodeURIComponent('Hello BGM, I would like to ask about ' + product.name + '.');
  link.target = '_blank'; link.rel = 'noopener noreferrer';
  return link;
}
for (const name of [...new Set(products.map(p => p.category))].sort()) {
  if (!category) break;
  const option = node('option', name); option.value = name; category.append(option);
}
function purchaseAction(product, className) {
  if (product.status === 'service') return enquiry(product, className);
  if (product.paymentEnabled) return button('Buy now', () => startPayment(product.id), className);
  const disabled = button('Checkout unavailable', () => {}, className); disabled.disabled = true; return disabled;
}
function displayPrice(product) {
  const presentation = presentations[product.id];
  const usd = product.usdReference || presentation?.usdReference;
  if (!usd || product.amounts?.USD) return product.price;
  const rateDate = product.usdRateDate || presentation?.usdRateDate;
  const date = rateDate ? ' approximate equivalent (rate date ' + new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(rateDate + 'T00:00:00Z')) + ')' : ' reference';
  return product.price + ' / US$' + usd + date;
}
function cover(product) {
  const presentation = presentations[product.id];
  const wrapper = node('div', undefined, 'cover');
  if (presentation?.image) {
    const image = document.createElement('img');
    image.src = 'assets/' + presentation.image + '.' + (presentation.extension || 'jpg');
    image.alt = presentation.imageAlt || product.name + ' — illustrative product mockup';
    if (presentation.imageFit === 'contain') image.classList.add('cover-contained');
    image.width = presentation.width || 1200; image.height = presentation.height || 800; image.loading = 'lazy'; image.decoding = 'async';
    wrapper.append(image);
  } else wrapper.append(node('span', product.name));
  return wrapper;
}
function productRequirements(product) {
  if (product.id === 'campus-bursary-documents') {
    return ['Requires Windows 11 x64. The one-time licence covers one institution and one computer. Eligible Campus Excel buyers receive access at no extra charge.'];
  }
  if (product.id.startsWith('campus-bursary-')) {
    return [
      'Microsoft 365 Excel for Windows 64-bit is the tested target. These are single-writer pilot workbooks, not secure multi-user accounting software. Review the operating guide, institution mappings and controls before use. Mac, Excel for the web and other versions are unverified.',
      'The displayed first-year amount includes the annual licence and standard setup. Storefront checkout is a one-time NGN payment; automatic renewal billing is not implemented. Renewal terms must be agreed before the licence term ends. The USD figure is a dated approximate equivalent.'
    ];
  }
  if (product.id === 'bgm-collections-bank') {
    return [
      'This is an offline Excel toolkit. It compares receipts, Paystack records, settlements, bank deposits and cashbook entries. It does not connect to your bank account.',
      'Ask BGM to confirm compatibility with your Excel version, input files and intended use before buying.'
    ];
  }
  if (product.id === 'nigeria-small-employer-payroll') {
    return ['Designed for desktop Microsoft Excel 2016 or later. Compatibility has yet to be verified in desktop Excel, Excel for the web and LibreOffice.'];
  }
  if (product.id === 'interactive-inventory-stock') {
    return ['This product is an offline Excel workbook. Ask BGM to confirm compatibility with your Excel version before buying.'];
  }
  if (product.id === 'interactive-sales-business-performance-tracker') {
    return ['Targets desktop Excel 2016 or later, but native Excel compatibility is unverified on Windows, Mac and the web. The Power Query workflow is also untested; use the macro-free paste-and-review import path unless you can validate it in your Excel installation.'];
  }
  return [product.status === 'service'
    ? 'Describe your workflow and required output. Scope, delivery and project terms are discussed in a proposal.'
    : 'Ask BGM about supported software, file formats or fit for your workflow before buying.'];
}
function renderComparison() {
  const selected = products.filter(product => comparedIds.has(product.id));
  const count = selected.length;
  $('#comparison-status').textContent = count === 0 ? 'Select up to three products using the checkboxes below.'
    : count === 1 ? 'One product selected. Select one more to compare.'
      : count + ' of ' + comparisonLimit + ' products selected.';
  $('#clear-comparison').hidden = count === 0;
  comparisonTable.parentElement.hidden = count < 2;
  for (const choice of grid.querySelectorAll('input[data-compare]')) {
    choice.checked = comparedIds.has(choice.value);
    choice.disabled = count >= comparisonLimit && !choice.checked;
    choice.closest('.compare-choice').querySelector('a').hidden = !choice.checked || count < 2;
  }
  if (count < 2) {
    comparisonTable.replaceChildren();
    return;
  }
  const head = node('thead'), header = node('tr'), feature = node('th', 'Details');
  feature.scope = 'col';
  header.append(feature);
  for (const product of selected) {
    const cell = node('th'), link = node('a', product.name);
    cell.scope = 'col';
    link.href = 'product.html?id=' + encodeURIComponent(product.id);
    cell.append(link);
    header.append(cell);
  }
  head.append(header);
  const body = node('tbody');
  for (const [label, values] of [
    ['Best for', product => [presentations[product.id]?.audience || product.short]],
    ['Price', product => [displayPrice(product)]],
    ['Requirements', productRequirements],
    ['What’s included', product => product.features || []]
  ]) {
    const row = node('tr'), heading = node('th', label);
    heading.scope = 'row';
    row.append(heading);
    for (const product of selected) {
      const cell = node('td');
      const details = values(product);
      if (label === 'What’s included' && details.length) {
        const list = node('ul');
        list.append(...details.map(detail => node('li', detail)));
        cell.append(list);
      } else {
        cell.append(...(details.length ? details : ['See product details.']).map(detail => node('p', detail)));
      }
      row.append(cell);
    }
    body.append(row);
  }
  comparisonTable.replaceChildren(head, body);
}
function matchesTask(product, task) {
  return tasks[task].includes(product.id) || (product.status !== 'service' &&
    taskKeywords[task].test(`${product.name} ${product.short} ${product.category}`));
}
function matchesFormat(product, selectedFormat) {
  if (selectedFormat === 'all') return true;
  if (product.status === 'service') return false;
  const label = presentations[product.id]?.format || '';
  const summary = [label, product.name, product.short].join(' ');
  const details = [summary, product.description, ...(product.features || [])].join(' ');
  if (selectedFormat === 'windows') {
    return /\b(?:windows (?:\w+ ){0,3}(?:apps?|software|installers?)|windows \d+(?:\/\d+)? x64|windows desktop tool)\b/i.test(details);
  }
  if (selectedFormat === 'excel') {
    return /\b(?:workbooks?|excel)\b/i.test(label) ||
      /\bexcel (?:\w+ ){0,2}(?:workbooks?|toolkits?|templates?|ledgers?|dashboards?)\b/i.test(details) ||
      /\bexcel\b/i.test(summary) && !/\b(?:windows (?:app|software)|import|export)\b/i.test(summary);
  }
  return /\b(?:career|education) guides\b/i.test(product.category) ||
    /\b(?:guide(?: collection| bundle)?|pdf (?:guide|ebook|resource|pack|worksheets?))\b/i.test(summary);
}
function render() {
  if (!grid) return;
  const query = search.value.toLowerCase().trim();
  const items = products.filter(p => (category.value === 'all' || p.category === category.value) &&
    matchesFormat(p, format?.value || 'all') &&
    (Object.hasOwn(tasks, audience) ? matchesTask(p, audience) :
      audience === 'all' || (audience === 'learning' ? ['Career Guides', 'Education Guides', 'Bundles'].includes(p.category) : ['Business Resources', 'Business Software', 'Bundles'].includes(p.category))) &&
    `${p.name} ${p.short} ${p.category}`.toLowerCase().includes(query));
  grid.replaceChildren(...items.map(p => {
    const card = node('article', undefined, 'card'), body = node('div', undefined, 'card-body');
    const actions = node('div', undefined, 'card-actions');
    const link = node('a', 'View resource →', 'product-link');
    link.href = 'product.html?id=' + encodeURIComponent(p.id);
    const titleLink = node('a', p.name); titleLink.href = link.href;
    const title = node('h3'); title.append(titleLink);
    actions.append(link, purchaseAction(p, 'buy'));
    body.append(node('span', presentations[p.id]?.format || p.category, 'tag'), title, node('p', p.short), node('div', displayPrice(p), 'price'), actions);
    if (isCampusWorkbook(p.id)) body.insertBefore(node('p', 'Step-by-step PDF user guide included in your product ZIP.', 'small'), actions);
    if (comparison && p.status !== 'service') {
      const controls = node('div', undefined, 'compare-choice'), label = node('label'), choice = node('input');
      choice.type = 'checkbox';
      choice.value = p.id;
      choice.dataset.compare = '';
      choice.setAttribute('aria-label', 'Compare ' + p.name);
      choice.addEventListener('change', () => {
        if (choice.checked && comparedIds.size < comparisonLimit) comparedIds.add(p.id);
        else comparedIds.delete(p.id);
        renderComparison();
      });
      const jump = node('a', 'View comparison', 'text-link');
      jump.href = '#comparison-title';
      label.append(choice, ' Compare');
      controls.append(label, jump);
      body.append(controls);
    }
    const artwork = node('a', undefined, 'cover-link'); artwork.href = link.href; artwork.setAttribute('aria-label', 'View ' + p.name); artwork.append(cover(p));
    card.append(artwork, body); return card;
  }));
  $('#empty').hidden = items.length > 0;
  $('#product-count').textContent = items.length + (items.length === 1 ? ' resource' : ' resources');
  grid.setAttribute('aria-busy', 'false');
  if (comparison) {
    comparison.hidden = !products.some(product => product.status !== 'service');
    renderComparison();
  }
}
async function renderProductSamples(product, buyButton) {
  const existingSamples = Object.hasOwn(productSamples, product.id) ? productSamples[product.id] : null;
  let files = existingSamples;
  if (!files) {
    if (product.status !== 'live' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.id)) return;
    const href = 'assets/product-samples/' + product.id + '.pdf';
    try {
      const response = await fetch(href, { method: 'HEAD', signal: AbortSignal.timeout(5000) });
      if (!response.ok || !/^application\/pdf(?:\s*;|$)/i.test(response.headers.get('Content-Type') || '')) return;
    } catch {
      return;
    }
    files = [['Download sample (PDF)', href]];
  }
  const samples = node('section', undefined, 'product-samples');
  samples.id = 'product-samples';
  const list = node('ul');
  for (const [label, href] of files) {
    const item = node('li'), link = node('a', label, 'text-link');
    link.href = href;
    if (href.endsWith('.pdf')) link.download = '';
    item.append(link);
    list.append(item);
  }
  samples.append(node('h2', 'Sample documents'),
    node('p', existingSamples ? 'These examples use fictional data.' : 'Preview the product before buying.'), list);
  buyButton.after(samples);
}
if (grid) grid.before(node('p', 'USD values are for reference. Checkout charges Nigerian naira (NGN); your bank’s conversion may differ. Product images are illustrative mockups.', 'small collection-note'));
function trackStorefront(event, productId) {
  window.fetch?.('/api/store-status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ event, productId }),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    keepalive: true
  }).catch(() => {});
}
function renderDetail() {
  const target = $('#product-detail');
  if (!target) return;
  target.setAttribute('aria-busy', 'false');
  const id = new URLSearchParams(location.search).get('id');
  const product = products.find(item => item.id === id);
  const serverDetail = target.querySelector('[data-seo-product]');
  if (!product) {
    if (serverDetail && !$('#catalog-retry').hidden) return;
    const robots = document.head.querySelector('meta[name="robots"]') || document.createElement('meta');
    robots.name = 'robots'; robots.content = 'noindex'; document.head.append(robots);
    target.replaceChildren(node('h1', 'This resource is not available.'), node('p', 'Return to the collection to see current resources, or contact BGM for help.'));
    return;
  }
  document.title = product.name + ' | BGM Digital Solutions';
  if (product.short?.trim()) document.querySelector('meta[name="description"]').content = product.short;
  const canonical = document.head.querySelector('link[rel="canonical"]') || document.createElement('link');
  canonical.rel = 'canonical'; canonical.href = 'https://www.bgmsolutions.site/product.html?id=' + encodeURIComponent(product.id); document.head.append(canonical);
  const presentation = presentations[product.id];
  const intro = node('div', undefined, 'detail-intro'), summary = node('div', undefined, 'detail-summary');
  const visual = node('figure', undefined, 'detail-visual'); visual.append(cover(product));
  if (product.status !== 'service') visual.append(node('figcaption', 'Illustrative mockup. Digital download; no physical product.'));
  const detailImage = visual.querySelector('img');
  if (detailImage) { detailImage.loading = 'eager'; detailImage.fetchPriority = 'high'; }
  if (!serverDetail && product.status === 'live') {
  const structuredData = document.createElement('script');
  structuredData.id = 'product-structured-data';
  structuredData.type = 'application/ld+json';
  structuredData.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    category: product.category,
    sku: product.id,
    ...(detailImage ? { image: new URL(detailImage.src, location.origin).href } : {}),
    brand: { '@type': 'Brand', name: 'BGM Digital Solutions' },
    ...(product.paymentEnabled && Object.keys(product.amounts).length === 1 ? {
      offers: Object.entries(product.amounts).map(([priceCurrency, amount]) => ({
        '@type': 'Offer',
        url: location.href,
        priceCurrency,
        price: (amount / 100).toFixed(2),
        availability: 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition'
      }))
    } : {})
  });
  document.head.append(structuredData);
  }
  const isHerbalWorkbook = product.id === 'herbal-plant-research-workbook';
  const price = node('div', displayPrice(product), 'detail-price');
  summary.append(node('p', product.category, 'eyebrow'), node('h1', product.name));
  if (isHerbalWorkbook) summary.append(price);
  summary.append(node('p', product.short, 'page-intro'));
  if (presentation) summary.append(node('p', presentation.audience, 'audience-description'));
  const isPayrollWorkbook = product.id === 'nigeria-small-employer-payroll';
  const buy = purchaseAction(product, 'btn primary buy');
  if (!isHerbalWorkbook) summary.append(price);
  if (isPayrollWorkbook || isHerbalWorkbook) {
    const sampleLink = node('a', isHerbalWorkbook ? 'View demo dashboard' : 'View sample', 'btn');
    sampleLink.href = isHerbalWorkbook ? '#herbal-dashboard' : '#payroll-sample';
    if (isPayrollWorkbook) sampleLink.addEventListener('click', () => trackStorefront('payroll_sample_opened', product.id));
    const actions = node('div', undefined, 'actions');
    actions.append(buy, sampleLink);
    summary.append(actions);
  } else summary.append(buy);
  void renderProductSamples(product, buy);
  if ((product.usdReference || presentation?.usdReference) && !product.amounts?.USD) {
    const rateDate = product.usdRateDate || presentation?.usdRateDate;
    const rateSource = presentation?.usdRateSource;
    const formattedDate = rateDate ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(rateDate + 'T00:00:00Z')) : null;
    const note = rateSource && formattedDate
      ? 'Indicative USD equivalent uses the ' + rateSource + ' dated ' + formattedDate + '. Checkout remains in NGN; your provider’s rate and fees may differ.'
      : product.usdRateDate
        ? 'Approximate equivalent uses the historical reference rate in effect on ' + product.usdRateDate + '. Checkout charges NGN; your bank’s conversion may differ.'
        : 'USD is a reference value. Checkout charges NGN; your bank’s conversion may differ.';
    summary.append(node('p', note, 'small'));
  }
  if (product.status !== 'service') {
    const policy = node('a', '7-day refunds · Read the policy →', 'policy-link'); policy.href = 'support.html#refunds'; summary.append(policy);
  }
  summary.append(node('p', product.status === 'service' ? 'Custom deployment is discussed before work begins.' : 'Secure payment through Paystack. Download after payment confirmation.', 'small'));
  intro.append(visual, summary);
  const content = node('div', undefined, 'detail-content'), included = node('section'), list = node('ul', undefined, 'included-list');
  list.append(...product.features.map(feature => node('li', feature)));
  if (isCampusWorkbook(product.id)) list.append(node('li', 'Beginner-friendly PDF user guide included in your product ZIP, with step-by-step help for setup, worksheets, reports and troubleshooting.'));
  included.append(node('p', 'Inside this resource', 'eyebrow'), node('h2', 'What you get'), node('p', product.description, 'product-description'), list);
  const requirements = node('section');
  requirements.append(node('h2', 'Before you buy'));
  if (isCampusWorkbook(product.id)) {
    requirements.append(node('p', 'Microsoft 365 Excel for Windows 64-bit is the tested target. These are single-writer pilot workbooks, not secure multi-user accounting software. Review the operating guide, institution mappings and controls before use. Mac, Excel for the web and other versions are unverified.'),
      node('p', 'The displayed first-year amount includes the annual licence and standard setup. Storefront checkout is a one-time NGN payment; automatic renewal billing is not implemented. Renewal terms must be agreed before the licence term ends. The USD figure is a dated approximate equivalent.'));
  } else if (product.id === 'campus-bursary-documents') {
    const installation = node('a', 'Read the Windows installation instructions');
    installation.href = 'campus-documents.html#installation';
    requirements.append(node('p', 'Windows 11 x64 on one computer. The installer is unsigned and may show a publisher warning. The app works offline without Excel.'), installation);
  } else if (isPayrollWorkbook) {
    requirements.append(
      node('p', 'Designed for desktop Microsoft Excel 2016 or later. The workbook is macro-free and works offline for one user. Native Excel, Excel for the web and LibreOffice compatibility have not been verified.'),
      node('p', 'Have a qualified Nigerian payroll professional review your rules and deductions before live use. Enter reviewed PAYE and statutory amounts manually. Printing and PDF export are manual.'));
  } else if (product.id === 'aluminium-job-costing') {
    requirements.append(node('p', 'Macro-free workbook tested in Windows desktop Excel 16.0, build 13127. Other versions, Mac, web and mobile are unverified. One writer, NGN only, and separate Excel licensing costs.'),
      node('p', 'All example fabrication rules, supplier prices and jobs are fictional and require competent fabricator review. This is a costing estimator, not engineering design, a cutting list, stock optimisation or validated manufacturer-system software. Pooled purchase quantities do not prove that actual cuts will fit the stock.'),
      node('p', 'Quote snapshots, customer approvals, printing and PDF export are manual. Worksheet protection prevents accidents and is not data security or immutable history. No tax engine, bank connection, inventory, supplier feed or CNC output is included. Review the stated fixed capacities and record complete actual costs before relying on job profit.'));
  } else if (product.id === 'school-fee-reconciliation') {
    requirements.append(node('p', 'Macro-free offline workbook tested in Microsoft Excel desktop for Windows 16.0, build 13127. Other Excel releases, Mac, web and mobile are unverified. One school and one writer per file; an Excel licence may be required.'),
      node('p', 'Prepared capacity: 100 rows per master table, 500 charges and allocations each, and 300 payments, credits, releases and returns each. Fees, optional charges, allocations, printing and PDF export are manual. Worksheet protection prevents accidental edits and is not data security.'),
      node('p', 'Unallocated family credit is shown separately from student debt. Reconcile against actual bank and cash evidence. No bank connection, online school-fee collection, automated reminders or secure multi-user access is included.'));
  } else if (product.id === 'drinks-stock-customer-book') {
    requirements.append(node('p', 'Macro-free workbook designed for offline use by one user at one depot. The 1,000 transaction-line layout uses formula controls and moving weighted-average stock costing. The final workbook rebuild was not reopened in native Excel after the last formula correction; desktop Excel is recommended, and other versions are unverified.'),
      node('p', 'Review each product’s unit conversions, opening balances, physical counts and dated purchase costs before use. Negative stock, duplicate IDs and invalid conversions require review in the reconciliation checks. Backdated entries can affect later running balances and moving average, so enter source transactions in date order and reconcile again after corrections.'),
      node('p', 'Customer receipts reduce an aggregate customer beverage balance; they are not allocated to individual invoices. Container movements and charges are separate from beverage inventory and sales. Printing and PDF export are manual. Workbook protection is not data security. This is not bank reconciliation or accounting/tax compliance.'));
  } else if (product.id === 'bgm-collections-bank') {
    requirements.append(node('p', 'This is an offline Excel toolkit. It compares receipts, Paystack records, settlements, bank deposits and cashbook entries. It does not connect to your bank account.'),
      node('p', 'Ask BGM to confirm compatibility with your Excel version, input files and intended use before buying.'));
  } else if (product.id === 'batch-and-balance') {
    requirements.append(node('p', 'Macro-free .xlsx designed for current Microsoft 365 Excel on Windows, Mac and the web. It does not require Python. Only the synthetic demo’s batch and quote calculations were checked in Windows desktop Excel. Mac Excel has not been tested, and Excel for the web has not been verified because the demo workbook could not be opened to a worksheet grid.'),
      node('p', 'The workbook uses one reporting currency and has no tax calculation or exchange-rate conversion. Quotes and history require a manual PDF and paste-values snapshot.'));
  } else if (product.id === 'rental-income-arrears-ledger') {
    requirements.append(node('p', 'Macro-free .xlsx tested in desktop Microsoft Excel 2019. Designed for one user working offline; prepared capacity is up to 300 charge and receipt rows. Other Excel versions, Mac and Excel for the web are unverified.'),
      node('p', 'Enter charges and cash collections separately. Refundable deposits are tracked separately from rent income. Rent schedules, allocations, reminders, statements, receipts, rollover and PDF export are manual. No automatic proration, legal late-fee/notice logic, bank feed, multi-user editing, tax reporting or audited accounting features are included. Worksheet protection is not data security.'),
      node('p', 'The example records are fictional. Confirm tenancy dates, agreed charges, deposits, payments and opening balances against your own records. This workbook is an operational record-keeping aid, not legal or accounting advice.'));
  } else if (product.id === 'client-pack-assembler') {
    requirements.append(node('p', 'Windows 10/11 x64, one user and one computer. The unsigned installer may show a Windows publisher warning. The packaged app was installed and launched in the current Windows environment; end-to-end GUI preflight and generation, clean-machine installation and Windows 10 behavior remain unverified. Source setup requires Node.js 22.12+ and npm. Excel is not required.'),
      node('p', 'Accepts .xlsx/.csv manifests and PDF sources, up to 2,000 rows and 1 GB of input per manifest. Processing is local. The tool does not convert Office files or images, perform OCR, bypass PDF passwords, verify or preserve digital signatures, encrypt output, redact, or provide multi-user controls. Review packs before sharing; combining or stamping can invalidate existing PDF signatures.'));
  } else if (product.id === 'furniture-quote-invoice') {
    requirements.append(node('p', 'Macro-free .xlsx designed for Excel 2016 or later. Native Excel acceptance for this release has not been verified. One user at a time; numbering is manual, one quote builder handles up to 10 lines, and accepted quote snapshots require manual paste-values capture. Printing and PDF export are manual.'),
      node('p', 'Starter specifications, component quantities and prices are fictional assumptions that a furniture maker must review. This workbook is a costing and document aid, not a furniture design tool, engineering standard, cut-list optimizer, inventory system or tax-compliance product. Configurable tax fields do not determine Nigerian tax treatment.'));
  } else if (product.status !== 'service') {
    requirements.append(node('p', 'These resources support preparation and practical work. They do not guarantee jobs, scholarships, clients or earnings. Ask BGM if you need a specific file format or have a question about suitability.'));
  } else requirements.append(node('p', 'Describe your workflow and required output. Scope, delivery and project terms are discussed in a proposal.'));
  requirements.append(enquiry(product, 'text-link'));
  const access = node('section');
  access.append(node('h2', 'Your files & support'), node('p', 'After payment, return to the confirmation page to download your files. Keep the page in the same browser. For access on another device, contact support with your payment reference and checkout email.'));
  const support = node('a', 'Downloads, support & 7-day refunds →', 'text-link'); support.href = 'support.html'; access.append(support);
  const campusDashboardVideoPosters = {
    'campus-bursary-package-a': 'assets/campus-package-a-dashboard.jpg',
    'campus-bursary-package-b': 'assets/campus-package-b-dashboard.jpg',
    'campus-bursary-full-excel': 'assets/campus-full-excel-dashboard.jpg'
  };
  const campusPoster = campusDashboardVideoPosters[product.id];
  if (campusPoster) {
    const preview = node('section', undefined, 'campus-video-preview dashboard-preview');
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.preload = 'none';
    video.poster = campusPoster;
    video.setAttribute('aria-label', 'Silent Campus Bursary dashboard preview');
    const videoSource = document.createElement('source');
    videoSource.src = 'https://assets.vidiq.com/compositions/4c3f39ac-4f49-4706-9de1-b7996cb7c215/zccp673aa19tyfsoejpw061m.mp4';
    videoSource.type = 'video/mp4';
    video.append(videoSource);
    const fileLink = node('a', 'Open the video preview in a new tab', 'text-link');
    fileLink.href = videoSource.src;
    fileLink.target = '_blank';
    fileLink.rel = 'noopener noreferrer';
    preview.append(node('p', 'Short video preview', 'eyebrow'), node('h2', 'Preview the Campus dashboards'), video,
      node('p', 'This silent preview shows the layouts of Packages A, B and Full Excel. All figures are fictional demo data.', 'small'), fileLink);
    content.append(preview);
  }
  const dashboardPreview = campusDashboardPreviews[product.id];
  if (dashboardPreview) {
    const [file, title] = dashboardPreview;
    const previewUrl = 'assets/' + file;
    const section = node('section', undefined, 'dashboard-preview');
    const figure = node('figure');
    const image = node('img');
    image.src = previewUrl;
    image.alt = title + ' dashboard with fictional demonstration data';
    image.loading = 'lazy';
    image.decoding = 'async';
    const fullSize = node('a');
    fullSize.href = previewUrl;
    fullSize.setAttribute('aria-label', 'Open full-size ' + title + ' dashboard preview');
    fullSize.append(image);
    const dashboardIncluded = product.features.includes('Redesigned dashboard included');
    const caption = dashboardIncluded ? 'Dashboard shown with fictional data.' : 'Dashboard design preview with fictional data. The current download uses the previous layout.';
    figure.append(fullSize, node('figcaption', caption));
    section.append(node('h2', title), figure);
    content.append(section);
  }
  if (isHerbalWorkbook) {
    const sample = node('section', undefined, 'dashboard-preview');
    sample.id = 'herbal-dashboard';
    const figure = node('figure');
    const image = node('img');
    image.src = 'assets/herbal-plant-research-workbook-dashboard.png';
    image.alt = 'Research dashboard from the workbook showing linked-record KPIs, citation and taxonomy review flags, publication trends and plant-part counts.';
    image.width = 2424;
    image.height = 1003;
    image.loading = 'lazy';
    const fullSize = node('a');
    fullSize.href = image.src;
    fullSize.setAttribute('aria-label', 'Open the full-size herbal research dashboard');
    fullSize.append(image);
    figure.append(fullSize, node('figcaption', 'Dashboard from the included workbook with synthetic demonstration data.'));
    sample.append(node('h2', 'Demo dashboard'), figure);
    content.append(sample);
  }
  if (isPayrollWorkbook) {
    const sample = node('section', undefined, 'dashboard-preview');
    sample.id = 'payroll-sample';
    const figure = node('figure');
    const image = node('img');
    image.src = 'assets/payroll-sample-payslip.png';
    image.alt = 'Fictional October payslip showing NGN 347,000 gross pay, NGN 24,500 in reviewed deductions and NGN 322,500 net pay.';
    image.width = 1022;
    image.height = 566;
    image.loading = 'lazy';
    const fullSize = node('a');
    fullSize.href = image.src;
    fullSize.setAttribute('aria-label', 'Open full-size sample payslip');
    fullSize.append(image);
    figure.append(fullSize, node('figcaption', 'Payslip worksheet from the demonstration workbook, using fictional employer and employee records.'));
    const steps = node('ol', undefined, 'included-list');
    steps.append(
      node('li', 'Set the pay period and enter employee records and effective-dated pay structures.'),
      node('li', 'Enter reviewed deductions in the payroll register and check the gross-to-net reconciliation.'),
      node('li', 'Select an employee’s payroll row on the Payslip sheet, review the layout, then print or export to PDF from Excel.'));
    sample.append(node('h2', 'Sample payslip and walkthrough'), figure, steps);
    content.append(sample);
  }
  content.append(included, requirements);
  if (product.status !== 'service') content.append(access);
  if (product.id === 'five-guide-bundle') {
    const ids = ['500-business-prompts', 'ai-side-hustles', 'remote-job-2026-2027', 'scholarships-abroad', 'first-upwork-client'];
    const guides = ids.map(id => products.find(item => item.id === id && item.status === 'live'));
    if (guides.every(Boolean)) {
      const bundle = node('section'), links = node('ul', undefined, 'included-list');
      for (const guide of guides) {
        const li = node('li'), link = node('a', guide.name);
        link.href = 'product.html?id=' + encodeURIComponent(guide.id); li.append(link); links.append(li);
      }
      bundle.append(node('h2', 'The five guides'), links);
      const total = guides.reduce((sum, guide) => sum + (guide.amounts?.NGN || 0), 0);
      if (guides.every(guide => Number.isSafeInteger(guide.amounts?.NGN)) && product.amounts?.NGN && total > product.amounts.NGN) {
        const money = amount => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount / 100);
        bundle.append(node('p', 'Bought separately: ' + money(total) + '. Bundle: ' + money(product.amounts.NGN) + '. Save ' + money(total - product.amounts.NGN) + '.', 'bundle-saving'));
      }
      included.after(bundle);
    }
  } else if (product.id === 'campus-bursary-full-excel') {
    const packageA = products.find(item => item.id === 'campus-bursary-package-a' && item.status === 'live');
    const packageB = products.find(item => item.id === 'campus-bursary-package-b' && item.status === 'live');
    const separate = (packageA?.amounts?.NGN || 0) + (packageB?.amounts?.NGN || 0);
    const saving = separate - (product.amounts?.NGN || 0);
    if (packageA && packageB && Number.isSafeInteger(separate) && Number.isSafeInteger(product.amounts?.NGN) && saving > 0) {
      const money = amount => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount / 100);
      const comparison = node('section');
      comparison.append(node('h2', 'Compare the first-year totals'), node('p', 'Package A and Package B separately: ' + money(separate) + '. Full Excel first-year total: ' + money(product.amounts.NGN) + '. Save ' + money(saving) + '.', 'bundle-saving'));
      included.after(comparison);
    }
  }
  target.replaceChildren(intro, content);
  if (product.status === 'live') trackStorefront('product_viewed', product.id);
}
function show(dialog) {
  lastFocus = document.activeElement;
  dialog.hidden = false; document.body.style.overflow = 'hidden';
  for (const background of document.querySelectorAll('main,header,footer')) background.inert = true;
  dialog.querySelector('button, input, a')?.focus();
}
function closeDialog(dialog) {
  dialog.hidden = true;
  if (dialog === checkoutModal) { selection = null; requestVersion++; }
  if (modal.hidden && checkoutModal.hidden) {
    document.body.style.overflow = '';
    for (const background of document.querySelectorAll('main,header,footer')) background.inert = false;
  }
  lastFocus?.focus();
}
function details(product) {
  const content = $('#modal-content'), list = node('ul');
  list.append(...product.features.map(feature => node('li', feature)));
  content.replaceChildren(node('span', product.category, 'tag'), node('h2', product.name), node('p', product.description),
    node('h3', "What's included"), list, node('div', product.price, 'price'), purchaseAction(product, 'btn primary'));
  show(modal);
}
function startPayment(id) {
  const product = products.find(p => p.id === id && p.paymentEnabled);
  if (!product) return;
  if (!modal.hidden) closeDialog(modal);
  selection = { product, key: null, fingerprint: null };
  requestVersion++;
  $('#checkout-email').value = '';
  const currency = $('#checkout-currency');
  currency.replaceChildren(...Object.keys(product.amounts).map(code => {
    const option = node('option', `${code} — ${new Intl.NumberFormat('en-NG', { style: 'currency', currency: code }).format(product.amounts[code] / 100)}`);
    option.value = code; return option;
  }));
  $('#currency-field').hidden = currency.options.length === 1;
  $('#checkout-product-name').textContent = product.name + ' — ' + currency.selectedOptions[0].textContent;
  currency.onchange = () => { $('#checkout-product-name').textContent = product.name + ' — ' + currency.selectedOptions[0].textContent; };
  errorBox.hidden = true; submit.disabled = false; submit.textContent = 'Continue to secure payment';
  show(checkoutModal); $('#checkout-email').focus();
  trackStorefront('checkout_started', product.id);
}
$('#close').addEventListener('click', () => closeDialog(modal));
$('#checkout-close').addEventListener('click', () => closeDialog(checkoutModal));
modal.setAttribute('aria-label', 'Product details');
for (const dialog of [modal, checkoutModal]) {
  dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true');
  dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(dialog); });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDialog(dialog);
    if (event.key !== 'Tab') return;
    const focusable = [...dialog.querySelectorAll('button:not(:disabled),a[href],input,select')].filter(element => !element.closest('[hidden]'));
    const first = focusable[0], last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  });
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!selection || !form.reportValidity() || submit.disabled) return;
  const current = selection, version = requestVersion;
  const email = $('#checkout-email').value.trim().toLowerCase(), currency = $('#checkout-currency').value;
  const fingerprint = JSON.stringify([current.product.id, email, currency]);
  // Keep retries, page reloads and reopened modals on the same attempt for this basket.
  if (current.fingerprint !== fingerprint) {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem('bgm-checkout')); } catch { /* Storage can be disabled. */ }
    current.key = saved?.fingerprint === fingerprint ? saved.key : crypto.randomUUID();
    current.fingerprint = fingerprint;
    try { sessionStorage.setItem('bgm-checkout', JSON.stringify({ fingerprint, key: current.key })); } catch { /* In-memory retries still work. */ }
  }
  submit.disabled = true; submit.textContent = 'Opening secure payment…'; errorBox.hidden = true;
  try {
    const session = await fetch('/api/session', { method: 'POST', signal: AbortSignal.timeout(15000) });
    if (version !== requestVersion) return;
    if (!session.ok) {
      const failure = await session.json().catch(() => null);
      throw new Error(typeof failure?.error === 'string' ? failure.error : 'Checkout could not start. Please refresh the page and try again.');
    }
    const response = await fetch('/api/initialize-payment', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(45000),
      body: JSON.stringify({ email, currency, productId: current.product.id, idempotencyKey: current.key })
    });
    const data = await response.json();
    if (version !== requestVersion) return;
    if (!response.ok || !data.authorization_url) throw new Error((data.error || 'Could not open checkout.') + (data.reference ? ` Reference: ${data.reference}` : ''));
    const target = new URL(data.authorization_url, location.origin);
    if (target.origin !== location.origin && (target.protocol !== 'https:' || target.hostname !== 'checkout.paystack.com')) throw new Error('Unexpected checkout address.');
    location.assign(target.href);
  } catch (error) {
    if (version !== requestVersion) return;
    errorBox.textContent = error.name === 'TimeoutError' ? 'Checkout is taking longer than expected. Retry the same purchase; avoid submitting another payment.' : error.message;
    errorBox.hidden = false;
  } finally {
    if (version === requestVersion) { submit.disabled = false; submit.textContent = 'Continue to secure payment'; }
  }
});
search?.addEventListener('input', render); category?.addEventListener('change', render);
format?.addEventListener('change', render);
$('#clear-comparison')?.addEventListener('click', () => {
  comparedIds.clear();
  renderComparison();
  $('#comparison-title').focus();
});
const filterButtons = document.querySelectorAll('[data-filter], [data-task]');
function selectAudience(next) {
  audience = next;
  category.value = 'all'; search.value = '';
  const url = new URL(location.href);
  if (Object.hasOwn(tasks, audience)) url.searchParams.set('task', audience);
  else if (url.searchParams.has('task')) url.searchParams.delete('task');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
  for (const tab of filterButtons) {
    tab.setAttribute('aria-pressed', String((tab.dataset.filter || tab.dataset.task) === audience));
  }
  render();
}
for (const element of document.querySelectorAll('[data-filter], [data-audience], [data-task]')) {
  element.addEventListener('click', () => {
    const next = element.dataset.filter || element.dataset.audience || element.dataset.task;
    selectAudience(element.dataset.task && audience === next ? 'all' : next);
  });
}
$('#clear-filters')?.addEventListener('click', () => {
  if (format) format.value = 'all';
  selectAudience('all');
});
const linkedTask = new URLSearchParams(location.search).get('task');
if (grid && Object.hasOwn(tasks, linkedTask)) {
  selectAudience(linkedTask);
  if (!location.hash) $('#products').scrollIntoView?.();
} else render();
renderDetail();
