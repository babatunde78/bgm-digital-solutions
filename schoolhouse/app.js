'use strict';
(() => {
  const M = window.SchoolModel;
  const key = 'bgm.schoolhouse.local.v1';
  const $ = selector => document.querySelector(selector);
  let state = loadState();
  let currentView = 'Dashboard';
  let viewFilters = { year: '', term: '', class: '', item: '', status: '', start: '', end: '' };
  let importRows = [];
  let importMappings = {};
  let importTarget = 'Students';
  let toastTimer;
  let deferredInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    $('#install-app').hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    $('#install-app').hidden = true;
  });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  const configs = {
    Students: { key: 'students', singular: 'Student', icon: '♧', fields: [['id','Student ID','text',1],['admissionNo','Admission number','text',1],['name','Student name','text',1],['guardianId','Guardian ID','text',0],['class','Current class','text',1],['arm','Arm','text',0],['status','Status','select',1,['Active','Inactive','Graduated','Left']],['year','Academic year','text',1]] },
    Guardians: { key: 'guardians', singular: 'Guardian', icon: '⌂', fields: [['id','Guardian ID','text',1],['name','Guardian name','text',1],['phone','Phone (optional)','text',0],['email','Email (optional)','email',0]] },
    Classes: { key: 'classes', singular: 'Class / arm', icon: '▦', fields: [['id','Class-arm ID','text',1],['class','Class','text',1],['arm','Arm','text',1],['teacher','Class teacher ID/name','text',0]] },
    'Fee Setup': { key: 'feeStructure', singular: 'Fee item', icon: '⚙', fields: [['id','Fee item ID','text',1],['year','Academic year','text',1],['term','Term','text',1],['class','Class','text',1],['item','Fee item','text',1],['amount','Amount','number',1],['optional','Optional charge','select',1,['No','Yes']]], note: 'Fee schedules are reference rules. Issued bills keep a snapshot of the class, term, year and amount at billing time.' },
    Billing: { key: 'charges', singular: 'Student charge', icon: '▤', fields: [['id','Charge ID','text',1],['studentId','Student ID','text',1],['year','Academic year','text',1],['term','Term','text',1],['classAtBilling','Class at billing','text',1],['item','Fee item','text',1],['amount','Amount','number',1],['discount','Scholarship / discount','number',0],['dueDate','Due date','date',1],['status','Charge status','select',1,['Open','Waived','Cancelled']]], note: 'A class transfer or new school year does not rewrite charges already issued. Discounts are recorded against identified charges.' },
    Attendance: { key: 'attendance', singular: 'Attendance record', icon: '◷', fields: [['id','Attendance ID','text',1],['date','Date','date',1],['studentId','Student ID','text',1],['status','Attendance status','select',1,['Present','Absent','Late','Excused']]] },
    Results: { key: 'results', singular: 'Results record', icon: '▧', fields: [['id','Results ID','text',1],['studentId','Student ID','text',1],['year','Academic year','text',1],['term','Term','text',1],['subject','Subject','text',1],['score','Score (summary only)','number',1],['status','Review status','select',1,['Draft','Reviewed','Issued']],], note: 'Results are a summary placeholder. This release does not calculate grades, class positions, promotions or issue official report cards.' },
    Staff: { key: 'staff', singular: 'Staff record', icon: '♙', fields: [['id','Staff ID','text',1],['name','Staff name','text',1],['role','Role','text',1],['status','Status','select',1,['Active','Inactive']]] }
  };
  function loadState() {
    try { const stored = localStorage.getItem(key); if (stored) return JSON.parse(stored); } catch { /* Use the included fictional state when browser storage is unavailable. */ }
    return M.demo();
  }
  function save() { localStorage.setItem(key, JSON.stringify(state)); updateSidebar(); }
  function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
  function currency(value) {
    const currencyCode = state.settings.currency || 'NGN';
    try { return new Intl.NumberFormat(undefined, { style:'currency', currency:currencyCode, maximumFractionDigits:currencyCode === 'NGN' ? 0 : 2 }).format(Number(value || 0)); }
    catch { return `${currencyCode} ${Number(value || 0).toLocaleString()}`; }
  }
  function toast(message, isError = false) {
    const node = $('#toast'); node.textContent = message; node.style.background = isError ? '#8c453d' : '#234537'; node.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove('show'), 2800);
  }
  function updateSidebar() {
    $('#school-name-side').textContent = state.settings.schoolName || 'School Operations';
    $('#school-period-side').textContent = [state.settings.year, state.settings.term].filter(Boolean).join(' · ') || 'Academic period not set';
    $('#student-count-nav').textContent = state.students.filter(row => row.status === 'Active').length;
    $('#exceptions-nav').textContent = M.validate(state).filter(row => row.status === 'FAIL').length;
  }
  const page = (title, subtitle, actions = '') => `<div class="page-title-row"><div><span class="eyebrow">SCHOOL OPERATIONS · ${escapeHtml(title.toUpperCase())}</span><h1 class="page-title">${escapeHtml(title)}</h1><p class="page-subtitle">${escapeHtml(subtitle)}</p></div><div class="title-actions">${actions}</div></div>`;
  function options(items, selected = '', label = 'All') { return `<option value="">${escapeHtml(label)}</option>${items.map(value => `<option ${String(value)===String(selected)?'selected':''} value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('')}`; }
  function filters() {
    const years = [...new Set(state.charges.map(row => row.year))]; const terms = [...new Set(state.charges.map(row => row.term))];
    const classes = [...new Set(state.charges.map(row => row.classAtBilling))]; const items = [...new Set(state.charges.map(row => row.item))];
    return `<div class="filter-row"><select class="filter-select" data-filter="year" aria-label="Filter academic year">${options(years,viewFilters.year,'All years')}</select><select class="filter-select" data-filter="term" aria-label="Filter term">${options(terms,viewFilters.term,'All terms')}</select><select class="filter-select" data-filter="class" aria-label="Filter class">${options(classes,viewFilters.class,'All classes')}</select><select class="filter-select" data-filter="item" aria-label="Filter fee item">${options(items,viewFilters.item,'All fee items')}</select><select class="filter-select" data-filter="status" aria-label="Filter payment status">${options(['Paid','Part paid','No payment','Overdue'],viewFilters.status,'All payment statuses')}</select><input class="filter-input" type="date" data-filter="start" aria-label="From date" value="${escapeHtml(viewFilters.start)}"><input class="filter-input" type="date" data-filter="end" aria-label="To date" value="${escapeHtml(viewFilters.end)}"><button class="btn ghost small" id="clear-filters">Clear filters</button><span class="filter-spacer"></span><span class="filter-summary">${escapeHtml(state.settings.year)} · ${escapeHtml(state.settings.term)} · ${escapeHtml(state.settings.currency)} ledger</span></div>`;
  }
  function kpi(label,value,foot,icon,action,color='') { return `<button class="kpi-card" data-action="${action}" style="--kpi-bg:${color||'#eef5ee'}"><span class="kpi-top"><span class="kpi-label">${label}</span><span class="kpi-icon">${icon}</span></span><span class="kpi-value">${value}</span><span class="kpi-foot">${foot}</span></button>`; }
  function chartBars(rows, empty, tone = '') {
    if (!rows.length) return `<div class="empty-state"><p>${empty}</p></div>`;
    const max = Math.max(...rows.map(row => row.total), 1);
    return `<div class="bar-chart">${rows.slice(0,6).map(row => `<div class="bar-row"><span class="bar-name">${escapeHtml(row.label)}</span><span class="bar-track"><span class="bar-fill ${tone}" style="display:block;width:${Math.max(2,row.total/max*100)}%"></span></span><span class="bar-value">${currency(row.total)}</span></div>`).join('')}</div>`;
  }
  function trendSvg(rows) {
    if (!rows.length) return '<div class="empty-state"><p>No collection dates match these filters.</p></div>';
    const ordered = rows.slice(-8), max = Math.max(...ordered.map(row => row.total),1), w=460,h=140,p=14;
    const points = ordered.map((row,index) => ({x:p+index*(w-2*p)/Math.max(ordered.length-1,1),y:h-p-(row.total/max)*(h-2*p),row}));
    const d=points.map((point,index)=>`${index?'L':'M'} ${point.x} ${point.y}`).join(' ');
    return `<svg class="trend-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Daily school collections"><defs><linearGradient id="trendGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#7aa284" stop-opacity=".26"/><stop offset="1" stop-color="#7aa284" stop-opacity="0"/></linearGradient></defs><line class="trend-grid" x1="0" y1="40" x2="${w}" y2="40"/><line class="trend-grid" x1="0" y1="85" x2="${w}" y2="85"/><path class="trend-fill" d="${d} L ${points.at(-1).x} ${h-p} L ${points[0].x} ${h-p} Z"/><path class="trend-line" d="${d}"/>${points.map(point=>`<circle class="trend-dot" cx="${point.x}" cy="${point.y}" r="3.5"><title>${escapeHtml(point.row.date)} ${currency(point.row.total)}</title></circle>`).join('')}${points.map((point,index)=>index===0||index===points.length-1||index===Math.floor(points.length/2)?`<text class="trend-axis" x="${point.x}" y="${h-1}" text-anchor="middle">${point.row.date.slice(5)}</text>`:'').join('')}</svg>`;
  }
  function dashboardView() {
    const data = M.dashboard(state, viewFilters);
    const overdueCount = data.charges.filter(row=>row.overdue).length;
    return `${page('Management dashboard','A clear view of school fees, collections and items needing attention.', '<button class="btn secondary" data-action="export-report">Export summary</button><button class="btn primary" data-action="quick-payment">＋ Record payment</button>')}${filters()}<div class="overview-note"><b>Local & private by design.</b><span>Student records are stored in this browser profile on this device. Back up the workspace regularly. Do not store more pupil data than your school needs.</span></div><section class="kpi-grid" aria-label="Management indicators">${kpi('Active students',data.activeStudents.toLocaleString(),`${data.fullyPaid+data.partial+data.noPay} billed this period`,'♧','students')}${kpi('Fees billed',currency(data.billed),'After discounts and scholarships','▤','billing')}${kpi('Fees collected',currency(data.collected),`${currency(data.paymentsToday)} recorded today`,'↙','payments','#eef6ef')}${kpi('Outstanding fees',currency(data.balance),`${overdueCount} overdue charge${overdueCount===1?'':'s'}`,'◷','debtors','#fbf2df')}${kpi('Collection rate',`${Math.round(data.collectionRate*100)}%`,`${currency(data.unallocated)} unallocated credit`,'↗','reconciliation','#edf4f5')}${kpi('Fully paid',data.fullyPaid.toLocaleString(),'Students with an issued bill','✓','paid')}${kpi('Part paid',data.partial.toLocaleString(),'Needs balance follow-up','◐','partial','#fbf2df')}${kpi('No payment',data.noPay.toLocaleString(),'Billed students without receipt','!','nopay','#fff0ee')}${kpi('Overdue balance',currency(data.overdue),'Review due dates and source records','⌛','overdue','#fff0ee')}${kpi('Discounts / scholarships',currency(data.discounts),'Applied against charge items','✳','discounts','#f6f2e8')}</section><section class="dashboard-grid"><article class="panel"><div class="panel-head"><div><h2 class="panel-title">Collections by class</h2><div class="panel-subtitle">Payments allocated to charges in the selected period</div></div><button class="panel-action" data-action="report-class">View list ↗</button></div>${chartBars(data.classCollections,'No class collections in this view.')}</article><article class="panel"><div class="panel-head"><div><h2 class="panel-title">Collection activity</h2><div class="panel-subtitle">Posted receipts by date · filtered range</div></div><button class="panel-action" data-action="report-daily">Daily report ↗</button></div>${trendSvg(data.dailyCollections)}</article></section><section class="dashboard-grid"><article class="panel"><div class="panel-head"><div><h2 class="panel-title">Term collection summary</h2><div class="panel-subtitle">Recognised payments after posted refunds</div></div><button class="panel-action" data-action="report-term">Term report ↗</button></div>${chartBars(data.termCollections,'No term totals in this view.','gold')}</article><article class="panel"><div class="panel-head"><div><h2 class="panel-title">Payment status</h2><div class="panel-subtitle">Students with charges in selected period</div></div><button class="panel-action" data-action="view-debtors">Open debtors ↗</button></div><div class="split-row"><span><span class="status-chip"><i class="status-dot"></i>Fully paid</span></span><b>${data.fullyPaid} students</b></div><div class="split-row"><span><span class="status-chip warning"><i class="status-dot"></i>Part paid</span></span><b>${data.partial} students</b></div><div class="split-row"><span><span class="status-chip danger"><i class="status-dot"></i>No payment</span></span><b>${data.noPay} students</b></div><div class="split-row"><span>Reconciliation checks</span><button class="panel-action" data-action="view-checks">${data.exceptions?`${data.exceptions} need review`:'All clear'} ↗</button></div></article></section>${recentPayments()}`;
  }
  function recentPayments() {
    const rows = M.paymentRows(state).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
    return `<section class="table-panel"><div class="table-panel-head"><div><h2 class="panel-title">Latest collections</h2><div class="panel-subtitle">Recent posted receipts · select a receipt to view its record</div></div><button class="panel-action" data-view="Payments">All payments ↗</button></div><div class="table-scroll"><table><thead><tr><th>Receipt reference</th><th>Date</th><th>Payer</th><th>Allocated to fees</th><th>Unallocated credit</th><th>Receipt status</th></tr></thead><tbody>${rows.length?rows.map(row=>`<tr><td class="primary-cell">${escapeHtml(row.reference)}<span class="secondary-cell">${escapeHtml(row.id)}</span></td><td>${escapeHtml(row.date)}</td><td>${escapeHtml(row.payer)}</td><td class="money">${currency(row.allocated)}</td><td>${row.unallocated?`<span class="status-chip warning">${currency(row.unallocated)}</span>`:currency(0)}</td><td><span class="status-chip"><i class="status-dot"></i>${escapeHtml(row.status)}</span></td></tr>`).join(''):'<tr><td colspan="6" class="table-empty">No payment records yet.</td></tr>'}</tbody></table></div></section>`;
  }
  function recordListView(name, search = '') {
    const config = configs[name]; const rows = state[config.key] || [];
    const find = search.toLowerCase();
    const shown = rows.filter(row=>!find||Object.values(row).some(value=>String(value).toLowerCase().includes(find)));
    let headers = config.fields.map(field=>field[1]); let keys=config.fields.map(field=>field[0]);
    if(name==='Billing') { headers=['Charge ID','Student','Class at billing','Year / term','Fee item','Billed','Paid','Balance','Due date','Age band','Status']; keys=['id','studentName','classAtBilling','period','item','billed','paid','balance','dueDate','ageBucket','paymentStatus']; }
    if(name==='Payments') { headers=['Receipt reference','Date','Payer','Method','Received','Allocated','Unallocated credit','Status']; keys=['reference','date','payer','method','amount','allocated','unallocated','status']; }
    return { rows:shown,headers,keys };
  }
  function tableHtml(name, search = '') {
    let {rows,headers,keys}=recordListView(name,search);
    const canEdit = !!configs[name];
    const reportRows=name==='Billing'?M.chargeRows(state):name==='Payments'?M.paymentRows(state):rows;
    if(name==='Billing') rows=reportRows.filter(row=>{let f=viewFilters;return(!f.year||row.year===f.year)&&(!f.term||row.term===f.term)&&(!f.class||row.classAtBilling===f.class)&&(!f.item||row.item===f.item)&&(!f.status||f.status==='Outstanding'&&row.balance>0||f.status==='Overdue'&&row.overdue);});
    if(name==='Payments') rows=reportRows.filter(row=>rows.some(shown=>shown.id===row.id)&&(!viewFilters.start||row.date>=viewFilters.start)&&(!viewFilters.end||row.date<=viewFilters.end));
    const cell=(row,key)=>{
      const value=row[key];
      if(key==='period')return `${escapeHtml(row.year)} · ${escapeHtml(row.term)}`;
      if(key==='ageBucket')return row.overdue?`<span class="status-chip ${row.overdueDays>60?'danger':'warning'}">${escapeHtml(value)}</span>`:'<span class="status-chip neutral">Current</span>';
      if(['amount','discount','billed','paid','balance','allocated','unallocated','net'].includes(key)) return `<span class="money">${currency(value)}</span>`;
      if(key==='studentName')return `${escapeHtml(value)}<span class="secondary-cell">${escapeHtml(row.admissionNo||row.studentId)}</span>`;
      if(key==='status'||key==='paymentStatus') {const tone=['Overdue','No payment','Left','Inactive','Cancelled'].includes(value)?'danger':['Part paid','Draft','Waived','Late'].includes(value)?'warning':value==='Issued'||value==='Paid'||value==='Posted'||value==='Active'?'':'neutral';return `<span class="status-chip ${tone}"><i class="status-dot"></i>${escapeHtml(value)}</span>`;}
      return escapeHtml(value);
    };
    return `<section class="table-panel"><div class="table-scroll"><table><thead><tr>${headers.map(head=>`<th>${escapeHtml(head)}</th>`).join('')}<th>Action</th></tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${keys.map(k=>`<td>${cell(row,k)}</td>`).join('')}<td><div class="row-actions">${name==='Payments'?`<button class="text-button" data-action="receipt" data-id="${escapeHtml(row.id)}">Receipt</button>`:`<button class="text-button" data-action="edit-record" data-type="${escapeHtml(name)}" data-id="${escapeHtml(row.id)}">Edit</button>`}<button class="text-button danger" data-action="delete-record" data-type="${escapeHtml(name)}" data-id="${escapeHtml(row.id)}">Remove</button></div></td></tr>`).join(''):`<tr><td colspan="${headers.length+1}" class="table-empty">No records match this view.</td></tr>`}</tbody></table></div></section>`;
  }
  function moduleView(name, search='') {
    const c=configs[name]; const rows=state[c.key]||[];
    const action=name==='Payments'?'<button class="btn primary" data-action="quick-payment">＋ Record payment</button>':`<button class="btn primary" data-action="add-record" data-type="${escapeHtml(name)}">＋ Add ${escapeHtml(c.singular.toLowerCase())}</button>`;
    const explain=c.note||{
      Students:'Student ID links every fee, attendance and results record. Changes to the current class do not alter issued historical bills.',
      Guardians:'Keep contact details limited to what the school needs. Link each pupil to a guardian ID rather than repeating contact details.',
      Classes:'Set up class and arm references before students and term billing.',
      'Fee Setup':'Configure fee items for each year, term and class. Optional charges require school-side eligibility and opt-in review.',
      Billing:'Bills preserve a class and term snapshot. Discounts apply to their named bill and reduce the amount due.',
      Attendance:'Attendance totals are summaries only. The system does not replace the official attendance register.',
      Results:'This results area is a summary placeholder. Official grading, assessment, promotion and reports need an approved school rule set.',
      Staff:'Minimal staff register only; no payroll, appraisal or access-control feature is included.'
    }[name];
    let actions=`${action}`;
    if(name==='Students'||name==='Guardians'||name==='Payments') actions+=`<button class="btn secondary" data-action="import-${name.toLowerCase()}">Import CSV</button>`;
    const countText=name==='Students'?`${rows.filter(row=>row.status==='Active').length} active · ${rows.length} total`:name==='Payments'?`${rows.length} posted receipt${rows.length===1?'':'s'}`:`${rows.length} record${rows.length===1?'':'s'}`;
    return `${page(name,explain,actions)}${name==='Billing'||name==='Payments'?filters():''}<div class="filter-row"><input class="search-box" type="search" placeholder="Search ${escapeHtml(name.toLowerCase())}…" value="${escapeHtml(search)}" data-search="records"><span class="filter-summary">${countText}</span></div>${tableHtml(name,search)}`;
  }
  function debtorView() {
    const rows=M.chargeRows(state).filter(row=>row.balance>0).sort((a,b)=>b.balance-a.balance);
    return `${page('Outstanding balances','Balances are calculated from issued fee items less discounts and explicit receipt allocations.','<button class="btn secondary" data-action="print">Print class list</button>')}<div class="filter-row"><select class="filter-select" data-filter="year">${options([...new Set(state.charges.map(row=>row.year))],viewFilters.year,'All years')}</select><select class="filter-select" data-filter="term">${options([...new Set(state.charges.map(row=>row.term))],viewFilters.term,'All terms')}</select><select class="filter-select" data-filter="class">${options([...new Set(state.charges.map(row=>row.classAtBilling))],viewFilters.class,'All classes')}</select><select class="filter-select" data-filter="item">${options([...new Set(state.charges.map(row=>row.item))],viewFilters.item,'All fee items')}</select><select class="filter-select" data-filter="status">${options(['Outstanding','Overdue'],viewFilters.status,'All balances')}</select></div><div class="summary-strip"><span>Open balance: <b>${currency(rows.reduce((n,row)=>n+row.balance,0))}</b></span><span>Students with balance: <b>${new Set(rows.map(row=>row.studentId)).size}</b></span><span>Overdue charge lines: <b>${rows.filter(row=>row.overdue).length}</b></span></div>${tableHtml('Billing')}`;
  }
  function reportsView() {
    const reports=[
      ['Student statement','A student-specific issued charge and payment history with opening arrears, receipts, discounts and current balance.','▤','student-statement'],
      ['Class outstanding-fees list','Students and fee items with an outstanding balance, grouped by class at billing.','≡','class-list'],
      ['Payment receipt record','Printable record of one saved receipt, including its allocations and unallocated credit.','↙','receipt'],
      ['Daily collection summary','Posted receipts for a selected date, by payment method and allocation status.','◷','daily'],
      ['Term management report','Term fees, discounts, receipts, balances, collection rate and reconciliation status.','▥','term']
    ];
    return `${page('Reports','Practical printable reports generated from local records.','<button class="btn secondary" data-action="export-all">Export data backup</button>')}<div class="report-grid">${reports.map(([title,desc,icon,id])=>`<article class="report-card"><span class="report-icon">${icon}</span><h3>${title}</h3><p>${desc}</p><button class="btn ghost small" data-action="report-${id}">Open report →</button></article>`).join('')}</div><section class="panel" style="margin-top:14px"><div class="panel-head"><div><h2 class="panel-title">Print and export</h2><div class="panel-subtitle">Use your browser print dialog to save the current report as PDF, or export transaction tables as CSV.</div></div></div><div class="privacy-note">Add the organisation name and report date before printing. The report pages use fictional examples until you load your school's data. Protect any PDF or spreadsheet export using your school's approved storage and access rules.</div></section>`;
  }
  function reconciliationView() {
    const checks=M.validate(state); const failed=checks.filter(row=>row.status==='FAIL');
    const totals=M.dashboard(state,{});
    return `${page('Reconciliation & checks','Review data integrity and the school-fees ledger before relying on reports.','<button class="btn secondary" data-action="export-report">Export check report</button>')}<div class="summary-strip"><span>Checks: <b>${checks.length}</b></span><span>Pass: <b>${checks.length-failed.length}</b></span><span>Review required: <b>${failed.length}</b></span><span>Available family credit: <b>${currency(totals.unallocated)}</b></span></div><div class="check-list">${checks.map(row=>`<article class="check-row"><span class="check-icon ${row.status==='PASS'?'pass':'fail'}">${row.status==='PASS'?'✓':'!'}</span><div><b>${escapeHtml(row.check)} <span class="status-chip ${row.status==='PASS'?'':'danger'}">${row.status}</span></b><small>${escapeHtml(row.note)}</small></div></article>`).join('')}</div><section class="panel" style="margin-top:14px"><h2 class="panel-title">Fee reconciliation controls</h2><p class="page-subtitle">Billed fees equal charge items less discounts. Collected fees are the net of posted receipts, allocations and posted refunds. Any payment remainder stays visible as unallocated family credit. A receipt split across siblings requires explicit allocations to each student's fee item.</p><div class="statement-total"><div><small>Fees due after discount</small><b>${currency(totals.billed)}</b></div><div><small>Allocated receipts net of refunds</small><b>${currency(totals.collected - totals.unallocated)}</b></div><div><small>Open student balances</small><b>${currency(totals.balance)}</b></div></div><div class="notice-box">Reconcile against bank/cash source evidence before term close. This local workspace cannot verify that money reached the school's account.</div></section>`;
  }
  function importsView() {
    return `${page('Import & export','Bring existing student, guardian and receipt records into a staged review before loading.','<button class="btn secondary" data-action="export-all">Download full backup</button>')}<section class="dashboard-grid"><article class="panel"><div class="panel-head"><div><h2 class="panel-title">Import staged records</h2><div class="panel-subtitle">Supported formats: .xlsx (first worksheet) or CSV</div></div></div><div class="notice-box">Import does not change existing rows. Reordered columns are mapped explicitly. Unmapped values and validation failures stay in the preview until corrected in the source file.</div><div class="report-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:14px"><article class="report-card"><span class="report-icon">♧</span><h3>Students</h3><p>Student ID, admission number, student name, guardian ID, current class, arm, status and academic year.</p><button class="btn ghost small" data-action="import-students">Choose student file →</button></article><article class="report-card"><span class="report-icon">⌂</span><h3>Guardians</h3><p>Guardian ID and name are required; phone and email are optional.</p><button class="btn ghost small" data-action="import-guardians">Choose guardian file →</button></article><article class="report-card"><span class="report-icon">↙</span><h3>Payments</h3><p>Receipt reference, date, payer, guardian ID, amount and method. Map fee allocations after review.</p><button class="btn ghost small" data-action="import-payments">Choose payment file →</button></article></div></article><article class="panel"><div class="panel-head"><div><h2 class="panel-title">Available export formats</h2><div class="panel-subtitle">Download your data or a dated backup at any time</div></div></div><div class="split-row"><span>Student / guardian / fee / payment registers</span><button class="panel-action" data-action="export-tables">CSV bundle ↗</button></div><div class="split-row"><span>Whole local workspace including allocations</span><button class="panel-action" data-action="export-all">JSON backup ↗</button></div><div class="split-row"><span>Open a previously saved workspace backup</span><button class="panel-action" data-action="restore-backup">Choose file ↗</button></div><p class="field-help">Backups may include identifiable student records. Store them in school-controlled, access-restricted locations.</p></article></section><section class="panel" style="margin-top:13px"><h2 class="panel-title">Review workflow</h2><div class="split-row"><span>1 · Select CSV file</span><b>Local file selection</b></div><div class="split-row"><span>2 · Map each source column</span><b>Required and optional fields labelled</b></div><div class="split-row"><span>3 · Review preview and validation</span><b>Duplicates, blanks and invalid types shown</b></div><div class="split-row"><span>4 · Load only passing rows</span><b>Source file remains unchanged</b></div></section>`;
  }
  function settingsView() {
    return `${page('School settings','Configure the local school name, currency and default academic period.','<button class="btn primary" data-action="edit-settings">Edit settings</button>')}<section class="panel"><div class="split-row"><span>School / organisation</span><b>${escapeHtml(state.settings.schoolName)}</b></div><div class="split-row"><span>Reporting currency</span><b>${escapeHtml(state.settings.currency)}</b></div><div class="split-row"><span>Default academic year</span><b>${escapeHtml(state.settings.year)}</b></div><div class="split-row"><span>Default term</span><b>${escapeHtml(state.settings.term)}</b></div><div class="split-row"><span>Local data store</span><span class="status-chip"><i class="status-dot"></i>This browser / device</span></div></section><section class="panel" style="margin-top:13px"><h2 class="panel-title">Data privacy notice</h2><div class="privacy-note" style="margin-top:12px">This product works locally and does not send school records to a cloud account or third-party service. Local processing reduces unnecessary data transfer but does not by itself guarantee privacy or legal compliance. The school remains responsible for lawful processing under applicable Nigerian or other African data-protection requirements, staff authorisation, device security, retention, backups, incident response and secure disposal. Do not store medical, biometric or other sensitive pupil details unless there is a lawful, school-approved need. Worksheet protection is not enterprise security.</div></section><section class="panel" style="margin-top:13px"><h2 class="panel-title">Backup and restoration</h2><p class="page-subtitle">Export a JSON backup after each collection/fee close and before changing academic years. Restore into a controlled browser profile and verify the checks before continuing. Reset Demo Data replaces the active local data and should only be used when a backup exists.</p><button class="btn secondary" data-action="export-all">Download JSON backup</button></section>`;
  }
  function instructionsView() {
    return `${page('Help & instructions','A guided setup sequence for an offline-first school workspace.')}<div class="report-grid">${[['01','Set up school','Enter school name, currency, academic year and term. Add class and arm references before students.'],['02','Add pupils & guardians','Use a unique Student ID for every pupil. Guardian contacts are stored once and linked by Guardian ID.'],['03','Set fees and issue bills','Configure fee items by class/year/term. Confirm optional-charge selection and scholarship eligibility, then enter a bill snapshot.'],['04','Record payments once','Record receipt reference, date, payer and amount. Explicitly allocate payment portions to fee items; sibling receipts may be split across pupils.'],['05','Reconcile & report','Check duplicates, unknown IDs, open balances and visible unallocated credit. Print the student or class report after reconciliation.'],['06','Back up locally','Download an encrypted or access-controlled school backup through your approved file-storage practice. The product itself does not encrypt or synchronise backups.']].map(([n,title,body])=>`<article class="report-card"><span class="eyebrow">STEP ${n}</span><h3 style="margin-top:12px">${title}</h3><p>${body}</p></article>`).join('')}</div><section class="panel" style="margin-top:13px"><h2 class="panel-title">Important limits</h2><p class="page-subtitle">One local browser/device at a time; no real-time multi-user editing, online fee collection, bank connection, cloud synchronisation, automated reminder service, statutory compliance guarantee or enterprise access control. Use CSV/JSON backups for transfers. Results is a summary placeholder only. Confirm current academic and fee rules with school leadership before use.</p><button class="btn secondary" data-action="export-all">Backup current workspace</button></section>`;
  }
  function reportView(kind, targetId='') {
    const today=new Date().toISOString().slice(0,10); const student=targetId?state.students.find(row=>row.id===targetId):null;
    if(kind==='student-statement') {
      if(!student)return `${page('Student statement','Choose a student to prepare a statement.')}${studentPicker()}`;
      const charges=M.chargeRows(state,{studentId:student.id});const totalBilled=M.sum(charges,'billed'),paid=M.sum(charges,'paid'),bal=M.sum(charges,'balance');
      const history=state.allocations.filter(row=>charges.some(charge=>charge.id===row.chargeId)).map(row=>{const payment=state.payments.find(p=>p.id===row.paymentId);const charge=state.charges.find(c=>c.id===row.chargeId);return payment&&charge?{date:payment.date,reference:payment.reference,item:charge.item,amount:row.amount}:null;}).filter(Boolean);
      return `${page('Student statement','Charge and allocated-payment history for one student.','<button class="btn secondary" data-action="print">Print / save PDF</button><button class="btn ghost" data-action="choose-student">Change student</button>')}<section class="panel print-report"><div class="statement-head"><div><div class="statement-brand">${escapeHtml(state.settings.schoolName)}</div><div class="page-subtitle">Student fee statement · Fictional software demonstration</div></div><div class="statement-meta">Printed ${today}<br>Reference: ${escapeHtml(student.id)}</div></div><div class="split-row"><span>Student</span><b>${escapeHtml(student.name)} · ${escapeHtml(student.admissionNo)}</b></div><div class="split-row"><span>Current class</span><b>${escapeHtml(student.class)} ${escapeHtml(student.arm||'')}</b></div><div class="statement-total"><div><small>Fees billed after discounts</small><b>${currency(totalBilled)}</b></div><div><small>Allocated payments</small><b>${currency(paid)}</b></div><div><small>Outstanding balance</small><b>${currency(bal)}</b></div></div><div class="table-scroll"><table><thead><tr><th>Year / term</th><th>Class at billing</th><th>Fee item</th><th>Due date</th><th>Billed</th><th>Paid</th><th>Balance</th></tr></thead><tbody>${charges.map(row=>`<tr><td>${escapeHtml(row.year)} · ${escapeHtml(row.term)}</td><td>${escapeHtml(row.classAtBilling)}</td><td>${escapeHtml(row.item)}${row.discount?`<span class="secondary-cell">Discount ${currency(row.discount)}</span>`:''}</td><td>${escapeHtml(row.dueDate)}</td><td>${currency(row.billed)}</td><td>${currency(row.paid)}</td><td class="money">${currency(row.balance)}</td></tr>`).join('')}</tbody></table></div><h3 class="panel-title" style="margin:19px 0 8px">Receipt allocation history</h3><div class="table-scroll"><table><thead><tr><th>Date</th><th>Receipt reference</th><th>Fee item</th><th>Allocated</th></tr></thead><tbody>${history.map(row=>`<tr><td>${escapeHtml(row.date)}</td><td>${escapeHtml(row.reference)}</td><td>${escapeHtml(row.item)}</td><td>${currency(row.amount)}</td></tr>`).join('')||'<tr><td colspan="4" class="table-empty">No allocations on record.</td></tr>'}</tbody></table></div><p class="field-help">This statement is a record summary. Confirm payments against school bank/cash source evidence.</p></section>`;
    }
    if(kind==='receipt') {
      const payment=targetId?state.payments.find(row=>row.id===targetId):null;if(!payment)return state.payments.length?`${page('Payment receipt','Choose a receipt to prepare a printable record.')}${paymentPicker()}`:`${page('Payment receipt','No receipts are available.')}`;
      const details=M.paymentRows(state).find(row=>row.id===payment.id);const allocated=details.allocations.map(row=>{const charge=state.charges.find(c=>c.id===row.chargeId),pupil=charge&&state.students.find(s=>s.id===charge.studentId);return charge&&pupil?{charge,pupil,amount:row.amount}:null;}).filter(Boolean);
      return `${page('Payment receipt','Receipt record and explicit fee allocations.','<button class="btn secondary" data-action="print">Print / save PDF</button>')}<section class="panel print-report"><div class="statement-head"><div><div class="statement-brand">${escapeHtml(state.settings.schoolName)}</div><div class="page-subtitle">Official school receipt record · fictional demonstration</div></div><div class="statement-meta">Receipt reference<br><b>${escapeHtml(payment.reference)}</b><br>${escapeHtml(payment.date)}</div></div><div class="split-row"><span>Received from</span><b>${escapeHtml(payment.payer)}</b></div><div class="split-row"><span>Payment method</span><b>${escapeHtml(payment.method)}</b></div><div class="statement-total"><div><small>Amount received</small><b>${currency(payment.amount)}</b></div><div><small>Allocated to fee items</small><b>${currency(details.allocated)}</b></div><div><small>Unallocated family credit</small><b>${currency(details.unallocated)}</b></div></div><div class="table-scroll"><table><thead><tr><th>Student</th><th>Student ID</th><th>Fee item</th><th>Year / term</th><th>Allocated</th></tr></thead><tbody>${allocated.map(row=>`<tr><td>${escapeHtml(row.pupil.name)}</td><td>${escapeHtml(row.pupil.id)}</td><td>${escapeHtml(row.charge.item)}</td><td>${escapeHtml(row.charge.year)} · ${escapeHtml(row.charge.term)}</td><td class="money">${currency(row.amount)}</td></tr>`).join('')||'<tr><td colspan="5" class="table-empty">No linked fee allocations. Credit remains visible for review.</td></tr>'}</tbody></table></div><p class="field-help">Authorised school staff should verify receipt details and issue/approve any official receipt through the school's normal process.</p></section>`;
    }
    let rows=[];let title='Term management report';
    if(kind==='daily') {title='Daily collection summary';const day=targetId||today;rows=M.paymentRows(state).filter(row=>row.date===day);}
    else if(kind==='class-list') {title='Class outstanding-fees list';rows=M.chargeRows(state).filter(row=>row.balance>0);}
    else {rows=M.chargeRows(state);}
    const billed=M.sum(rows,'billed'),paid=M.sum(rows,'paid'),balance=M.sum(rows,'balance');
    return `${page(title,`Prepared ${today} · ${state.settings.year} · ${state.settings.term}`,'<button class="btn secondary" data-action="print">Print / save PDF</button>')}<section class="panel print-report"><div class="statement-head"><div><div class="statement-brand">${escapeHtml(state.settings.schoolName)}</div><div class="page-subtitle">${escapeHtml(title)} · Fictional / local workspace report</div></div><div class="statement-meta">Run date: ${today}<br>Academic period: ${escapeHtml(state.settings.year)} / ${escapeHtml(state.settings.term)}</div></div><div class="statement-total"><div><small>${kind==='daily'?'Receipts recorded':'Fees due after discounts'}</small><b>${currency(kind==='daily'?M.sum(rows,'net'):billed)}</b></div><div><small>${kind==='daily'?'Receipt count':'Allocated receipts'}</small><b>${kind==='daily'?rows.length:currency(paid)}</b></div><div><small>${kind==='daily'?'Unallocated credit':'Open student balance'}</small><b>${currency(kind==='daily'?M.sum(rows,'unallocated'):balance)}</b></div></div><div class="table-scroll"><table><thead><tr>${kind==='daily'?'<th>Date</th><th>Receipt reference</th><th>Payer</th><th>Method</th><th>Received</th><th>Allocated</th><th>Unallocated</th>':'<th>Student / admission</th><th>Class at billing</th><th>Year / term</th><th>Fee item</th><th>Due date</th><th>Billed</th><th>Paid</th><th>Balance</th><th>Status</th>'}</tr></thead><tbody>${rows.length?kind==='daily'?rows.map(row=>`<tr><td>${escapeHtml(row.date)}</td><td>${escapeHtml(row.reference)}</td><td>${escapeHtml(row.payer)}</td><td>${escapeHtml(row.method)}</td><td>${currency(row.amount)}</td><td>${currency(row.allocated)}</td><td>${currency(row.unallocated)}</td></tr>`).join(''):rows.map(row=>`<tr><td>${escapeHtml(row.studentName)}<span class="secondary-cell">${escapeHtml(row.admissionNo)}</span></td><td>${escapeHtml(row.classAtBilling)}</td><td>${escapeHtml(row.year)} · ${escapeHtml(row.term)}</td><td>${escapeHtml(row.item)}</td><td>${escapeHtml(row.dueDate)}</td><td>${currency(row.billed)}</td><td>${currency(row.paid)}</td><td>${currency(row.balance)}</td><td>${escapeHtml(row.paymentStatus)}</td></tr>`).join(''):'<tr><td colspan="9" class="table-empty">No entries match the report.</td></tr>'}</tbody></table></div><p class="field-help">Check this report against the source registers before distributing. Local report output does not verify bank settlement.</p></section>`;
  }
  function studentPicker() {return `<div class="panel"><label class="field-label" for="report-student">Choose student</label><select class="field-control" id="report-student">${state.students.map(row=>`<option value="${escapeHtml(row.id)}">${escapeHtml(row.name)} · ${escapeHtml(row.admissionNo)}</option>`).join('')}</select><button class="btn primary" style="margin-top:12px" data-action="open-selected-statement">Open statement</button></div>`;}
  function paymentPicker() {return `<div class="panel"><label class="field-label" for="report-payment">Choose receipt</label><select class="field-control" id="report-payment">${state.payments.filter(row=>row.status==='Posted').map(row=>`<option value="${escapeHtml(row.id)}">${escapeHtml(row.reference)} · ${escapeHtml(row.payer)} · ${currency(row.amount)}</option>`).join('')}</select><button class="btn primary" style="margin-top:12px" data-action="open-selected-receipt">Open receipt</button></div>`;}
  function render(view=currentView, search='') {
    currentView=view; $('#crumb-current').textContent=view;
    document.querySelectorAll('.nav-link').forEach(link=>link.classList.toggle('active',link.dataset.view===view));
    let html;
    if(view==='Dashboard')html=dashboardView();
    else if(configs[view])html=moduleView(view,search);
    else if(view==='Reports')html=reportsView();
    else if(view==='Reconciliation')html=reconciliationView();
    else if(view==='Imports')html=importsView();
    else if(view==='Settings')html=settingsView();
    else if(view==='Instructions')html=instructionsView();
    else if(view==='Outstanding balances')html=debtorView();
    else if(view==='Student statement')html=reportView('student-statement',window.reportStudentId);
    else if(view==='Payment receipt')html=reportView('receipt',window.reportPaymentId);
    else if(view.startsWith('Report:'))html=reportView(view.slice(7),window.reportTargetId||'');
    else html=dashboardView();
    $('#view-root').innerHTML=html;
    if(view==='Dashboard'){
      const totals=M.dashboard(state,viewFilters);
      const period=document.createElement('section');period.className='collection-period panel';
      period.innerHTML=`<div class="period-cell"><span>Collected today</span><b>${currency(totals.paymentsToday)}</b></div><div class="period-cell"><span>Collected this week</span><b>${currency(totals.paymentsThisWeek)}</b></div><div class="period-cell"><span>Collected this month</span><b>${currency(totals.paymentsThisMonth)}</b></div><small>Posted receipts, net of recorded refunds. Unallocated credits remain visible for reconciliation.</small>`;
      $('#view-root').querySelector('.dashboard-grid')?.before(period);
    }
    updateSidebar();
  }
  function openRecord(type,id='') {
    const c=configs[type]; const old=id?state[c.key].find(row=>row.id===id):null;
    $('#dialog-kicker').textContent=type.toUpperCase();$('#dialog-title').textContent=`${old?'Edit':'Add'} ${c.singular.toLowerCase()}`;$('#form-error').textContent='';
    $('#dialog-fields').innerHTML=c.fields.map(([key,label,kind,required,opts])=>{
      let value=old?.[key]??(key==='year'?state.settings.year:key==='term'?state.settings.term:key==='dueDate'?new Date().toISOString().slice(0,10):'');
      if(key==='optional')value=value?'Yes':'No';
      const control=kind==='select'?`<select class="field-control" name="${key}" ${required?'required':''}>${opts.map(option=>`<option value="${escapeHtml(option)}" ${String(option)===String(value)?'selected':''}>${escapeHtml(option)}</option>`).join('')}</select>`:kind==='number'?`<input class="field-control" type="number" step="0.01" min="0" name="${key}" value="${escapeHtml(value)}" ${required?'required':''}>`:kind==='date'?`<input class="field-control" type="date" name="${key}" value="${escapeHtml(value)}" ${required?'required':''}>`:`<input class="field-control" type="${kind==='email'?'email':'text'}" name="${key}" value="${escapeHtml(value)}" ${required?'required':''}>`;
      const labelText=label+(required?' *':'');
      return `<div class="form-field"><label class="field-label">${escapeHtml(labelText)}</label>${control}${key==='id'&&old?'<span class="field-help">Stable record key. Keep it unchanged to preserve links.</span>':''}</div>`;
    }).join('');
    const form=$('#record-form');form.dataset.type=type;form.dataset.id=id;$('#edit-dialog').showModal();
  }
  function openPayment() {
    const openCharges=M.chargeRows(state).filter(row=>row.balance>0);
    $('#dialog-kicker').textContent='PAYMENT ENTRY';$('#dialog-title').textContent='Record receipt';$('#form-error').textContent='';
    $('#dialog-fields').innerHTML=`<div class="form-field"><label class="field-label">Receipt / bank reference *</label><input name="reference" class="field-control" required></div><div class="form-field"><label class="field-label">Payment date *</label><input name="date" type="date" class="field-control" value="${new Date().toISOString().slice(0,10)}" required></div><div class="form-field"><label class="field-label">Payer name *</label><input name="payer" class="field-control" required></div><div class="form-field"><label class="field-label">Guardian ID (optional)</label><select name="guardianId" class="field-control">${options(state.guardians.map(row=>row.id),'','Select if known')}</select></div><div class="form-field"><label class="field-label">Amount received *</label><input name="amount" type="number" min="0.01" step="0.01" class="field-control" required></div><div class="form-field"><label class="field-label">Payment method *</label><select name="method" class="field-control" required>${options(['Transfer','Cash','POS','Cheque','Other'],'','Choose method')}</select></div><div class="form-field full"><label class="field-label">Explicit fee allocations (optional)</label><div class="import-preview"><table><thead><tr><th>Charge ID</th><th>Student</th><th>Fee item</th><th>Balance due</th><th>Allocation</th></tr></thead><tbody>${openCharges.map(row=>`<tr><td>${escapeHtml(row.id)}<input type="hidden" value="${escapeHtml(row.id)}" data-charge-id></td><td>${escapeHtml(row.studentName)}</td><td>${escapeHtml(row.item)}</td><td>${currency(row.balance)}</td><td><input class="filter-input" min="0" max="${row.balance}" step="0.01" type="number" data-allocation="${escapeHtml(row.id)}" aria-label="Allocate amount to ${escapeHtml(row.id)}"></td></tr>`).join('')}</tbody></table></div><span class="field-help">Enter each portion explicitly. One family receipt may be allocated across siblings. Any remainder is saved as unallocated credit and must be reviewed before release or refund.</span></div>`;
    $('#record-form').dataset.type='Payments';$('#record-form').dataset.id='';$('#edit-dialog').showModal();
  }
  function submitRecord(form) {
    const type=form.dataset.type;const id=form.dataset.id;const c=configs[type];const data=Object.fromEntries(new FormData(form).entries());
    for(const [key,,kind] of c.fields)if(kind==='number'&&data[key]!=='')data[key]=Number(data[key]);
    if(type==='Fee Setup')data.optional=data.optional==='Yes';
    const rows=state[c.key];const uniqueFields=type==='Students'?['id','admissionNo']:type==='Payments'?['id','reference']:['id'];
    for(const field of uniqueFields){if(rows.some(row=>row[field]&&String(row[field]).toLowerCase()===String(data[field]||'').toLowerCase()&&row.id!==id))throw new Error(`Duplicate ${field==='id'?'record ID':field}. Check the original record.`);}
    if(type==='Billing'&&Number(data.discount||0)>Number(data.amount))throw new Error('Scholarship/discount cannot exceed the billed amount.');
    if(type==='Billing'&&Number(data.amount)<=0)throw new Error('A billed amount must be greater than zero.');
    if(type==='Billing'&&!state.feeStructure.some(fee=>fee.year===data.year&&fee.term===data.term&&fee.class===data.classAtBilling&&fee.item.toLowerCase()===data.item.toLowerCase()))throw new Error('This fee item is not mapped to the selected year, term and class in Fee Setup. Add or correct the schedule first.');
    if(type==='Students'&&data.guardianId&&!state.guardians.some(row=>row.id===data.guardianId))throw new Error('Guardian ID is not in the guardian register. Add or map the guardian first.');
    if(type==='Students'&&data.status==='Active'&&!data.class)throw new Error('Active students need a current class.');
    const row={...data,...(type==='Billing'?{discount:Number(data.discount||0)}:{})};
    if(id){const index=rows.findIndex(item=>item.id===id);rows[index]=row;}else rows.push(row);
    save();$('#edit-dialog').close();render(type);toast(`${c.singular} saved.`);
  }
  function openImport(type) {
    importTarget=type[0].toUpperCase()+type.slice(1).toLowerCase();
    const input=document.createElement('input');input.type='file';input.accept='.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';input.addEventListener('change',async()=>{
      const file=input.files[0];if(!file)return;
      let parsed;
      try{parsed=/\.xlsx$/i.test(file.name)?await M.readXlsx(await file.arrayBuffer()):M.parseCsv(await file.text());}
      catch(error){toast(`Could not read this file: ${error.message}`,true);return;}
      if(parsed.length<2){toast('The first worksheet or CSV needs a header row and at least one data row.',true);return;}
      const headers=parsed[0].map((h,i)=>String(h).trim()||`Column ${i+1}`);importRows=parsed.slice(1).map(values=>Object.fromEntries(headers.map((header,i)=>[header,String(values[i]||'').trim()])));importMappings={};
      showImportPreview(headers);
    });input.click();
  }
  function importFields() {
    if(importTarget==='Students')return [['id','Student ID',true],['admissionNo','Admission number',true],['name','Student name',true],['guardianId','Guardian ID',false],['class','Current class',true],['arm','Arm',false],['status','Status',true],['year','Academic year',true]];
    if(importTarget==='Guardians')return [['id','Guardian ID',true],['name','Guardian name',true],['phone','Phone',false],['email','Email',false]];
    return [['reference','Payment reference',true],['date','Payment date',true],['payer','Payer name',true],['guardianId','Guardian ID',false],['amount','Amount received',true],['method','Method',true]];
  }
  function showImportPreview(headers) {
    $('#import-panel').innerHTML=`<div class="import-status">${importRows.length} row${importRows.length===1?'':'s'} detected · ${headers.length} columns · ${escapeHtml(importTarget)}</div><div class="import-map-grid">${importFields().map(([field,label,required])=>`<div class="form-field"><label class="field-label">${escapeHtml(label)} ${required?'<span class="required">Required</span>':'Optional'}</label><select class="field-control import-map" data-field="${field}">${options(headers,importMappings[field]||'','Select source column')}</select></div>`).join('')}</div><div id="import-validation" class="notice-box red" style="margin-top:11px">Map each required field. The system will not guess column meanings.</div><div class="import-preview"><table><thead><tr>${headers.map(h=>`<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${importRows.slice(0,8).map(row=>`<tr>${headers.map(h=>`<td>${escapeHtml(row[h])}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="field-help">Preview shows the first 8 rows. The selected source file remains unchanged. Extra source columns stay unmapped and are not imported.</p>`;
    $('#apply-import').disabled=true;$('#import-dialog').showModal();runImportValidation();
  }
  function mappedRows() { return importRows.map(source=>Object.fromEntries(importFields().filter(([field])=>importMappings[field]).map(([field])=>[field,source[importMappings[field]]||'']))); }
  function runImportValidation() {
    const rows=mappedRows();const missing=importFields().filter(([field,,required])=>required&&!importMappings[field]).map(([,label])=>label+' is unmapped');
    const issues=[];
    if(importTarget==='Students')issues.push(...M.validateStudentImport(state,rows).flatMap(check=>check.errors.map(message=>`Row ${check.row}: ${message}`)));
    if(importTarget==='Guardians') {const ids=new Set(state.guardians.map(row=>row.id));rows.forEach((row,i)=>{if(!row.id||!row.name)issues.push(`Row ${i+2}: Guardian ID and name are required`);if(ids.has(row.id))issues.push(`Row ${i+2}: Duplicate guardian ID ${row.id}`);ids.add(row.id);});}
    if(importTarget==='Payments') {const refs=new Set(state.payments.map(row=>row.reference.toLowerCase()));rows.forEach((row,i)=>{if(!row.reference||!row.payer)issues.push(`Row ${i+2}: Payment reference and payer are required`);if(refs.has((row.reference||'').toLowerCase()))issues.push(`Row ${i+2}: Duplicate payment reference`);refs.add((row.reference||'').toLowerCase());if(!M.isDate(row.date))issues.push(`Row ${i+2}: Invalid date`);if(!Number.isFinite(Number(row.amount))||Number(row.amount)<=0)issues.push(`Row ${i+2}: Amount must be positive`);if(row.guardianId&&!state.guardians.some(g=>g.id===row.guardianId))issues.push(`Row ${i+2}: Unidentified guardian`);});}
    const message=missing.length||issues.length?`${missing.length+issues.length} issue${missing.length+issues.length===1?'':'s'} to resolve before loading. ${[...missing,...issues].slice(0,5).join(' · ')}`:`All ${rows.length} rows pass the current ${importTarget.toLowerCase()} checks. Review the preview, then load.`;
    const box=$('#import-validation');box.className=`notice-box ${missing.length||issues.length?'red':'green'}`;box.textContent=message;$('#apply-import').disabled=!!(missing.length||issues.length)||rows.length===0;
    importRows._mapped=rows;
  }
  function loadImport() {
    const rows=importRows._mapped||[];const config=importTarget==='Students'?configs.Students:importTarget==='Guardians'?configs.Guardians:null;
    if(config)state[config.key].push(...rows.map(row=>({...row,...(importTarget==='Students'?{year:row.year||state.settings.year,status:row.status||'Active'}:{})})));
    else if(importTarget==='Payments')state.payments.push(...rows.map((row,index)=>({id:`IMP-${Date.now()}-${index+1}`,reference:row.reference,date:row.date,payer:row.payer,guardianId:row.guardianId,amount:Number(row.amount),method:row.method||'Other',status:'Posted'})));
    save();$('#import-dialog').close();render(importTarget);toast(`${rows.length} reviewed ${importTarget.toLowerCase()} row${rows.length===1?'':'s'} loaded. Payment fee allocations still need explicit entry.`);
  }
  function download(name,content,type='text/plain') {const url=URL.createObjectURL(new Blob([content],{type}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1200);}
  function csvValue(value) {const text=String(value??'');return /[",\r\n]/.test(text)?`"${text.replace(/"/g,'""')}"`:text;}
  function exportTable(keyName) {const rows=state[keyName]||[];const headers=[...new Set(rows.flatMap(row=>Object.keys(row)))];const body=[headers.join(','),...rows.map(row=>headers.map(header=>csvValue(row[header])).join(','))].join('\r\n');download(`${keyName}-schoolhouse.csv`,body,'text/csv;charset=utf-8');}
  function exportTables() {['students','guardians','classes','feeStructure','charges','payments','allocations','attendance','results','staff','credits','refunds','reversals'].forEach((keyName,index)=>setTimeout(()=>exportTable(keyName),index*130));}
  function backup() {download(`schoolhouse-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify({product:'Schoolhouse Offline School Operations',version:'1.3.0-review',exportedAt:new Date().toISOString(),state},null,2),'application/json');}
  function restoreBackup() {const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.addEventListener('change',async()=>{const file=input.files[0];if(!file)return;try{const payload=JSON.parse(await file.text());if(!payload.state||!Array.isArray(payload.state.students)||!Array.isArray(payload.state.charges)||!Array.isArray(payload.state.payments))throw new Error('Unsupported workspace backup.');if(!confirm('Replace the current local workspace with the selected backup? Download a backup of current data first if needed.'))return;state=payload.state;save();render('Dashboard');toast('Workspace restored. Review Reconciliation & checks.');}catch(error){toast(error.message||'Could not read backup.',true);}});input.click();}
  function receiptId(payment) {window.reportPaymentId=payment;render('Payment receipt');}
  function deleteRecord(type,id) {
    if(!confirm(`Remove this ${type.slice(0,-1).toLowerCase()} record? Historical student and financial records are retained.`))return;
    const config=configs[type];
    if(type==='Payments') {const payment=state.payments.find(row=>row.id===id);if(payment)payment.status='Cancelled';}
    else if(type==='Billing') {
      if(state.allocations.some(row=>row.chargeId===id)){toast('This charge has linked receipts. Preserve the history and use the school-approved correction process.',true);return;}
      const charge=state.charges.find(row=>row.id===id);if(charge)charge.status='Cancelled';
    } else if(type==='Students') {const student=state.students.find(row=>row.id===id);if(student)student.status='Inactive';}
    else {
      const linked=type==='Guardians'&&state.students.some(row=>row.guardianId===id)||type==='Fee Setup'&&state.charges.some(charge=>{const fee=state.feeStructure.find(row=>row.id===id);return fee&&charge.year===fee.year&&charge.term===fee.term&&charge.classAtBilling===fee.class&&charge.item.toLowerCase()===fee.item.toLowerCase();});
      if(linked){toast('This reference is used by historical school records and cannot be removed.',true);return;}
      const ix=state[config.key].findIndex(row=>row.id===id);if(ix>=0)state[config.key].splice(ix,1);
    }
    save();render(type);toast('Record updated. Review linked checks.');
  }
  function runAction(button) {
    const action=button.dataset.action;const type=button.dataset.type;const id=button.dataset.id;
    if(button.dataset.view){render(button.dataset.view);return;}
    if(action==='add-record')openRecord(type);
    else if(action==='edit-record')openRecord(type,id);
    else if(action==='delete-record')deleteRecord(type,id);
    else if(action==='quick-payment')openPayment();
    else if(action==='import-students'||action==='import-guardians'||action==='import-payments')openImport(action.slice(7));
    else if(action==='print')window.print();
    else if(action==='export-all')backup();
    else if(action==='export-tables')exportTables();
    else if(action==='export-report')download('schoolhouse-current-summary.json',JSON.stringify({generatedAt:new Date().toISOString(),dashboard:M.dashboard(state,viewFilters),checks:M.validate(state)},null,2),'application/json');
    else if(action==='edit-settings')openSettings();
    else if(action==='view-debtors')render('Outstanding balances');
    else if(action==='view-checks')render('Reconciliation');
    else if(action==='receipt')receiptId(id);
    else if(action==='choose-student'){window.reportStudentId='';render('Student statement');}
    else if(action==='open-selected-statement'){window.reportStudentId=$('#report-student').value;render('Student statement');}
    else if(action==='open-selected-receipt'){window.reportPaymentId=$('#report-payment').value;render('Payment receipt');}
    else if(action==='report-student-statement'){window.reportStudentId='';render('Student statement');}
    else if(action==='report-receipt'){window.reportPaymentId='';render('Payment receipt');}
    else if(action==='report-class-list')render('Outstanding balances');
    else if(action==='report-daily'){window.reportTargetId=new Date().toISOString().slice(0,10);render('Report:daily');}
    else if(action==='report-term')render('Report:term');
    else if(action==='report-class')render('Report:class-list');
    else if(action==='import-target')openImport(button.dataset.import);
    else if(action==='restore-backup')restoreBackup();
    else if(action==='report-paid')render('Students');
    else if(action==='report-partial'||action==='report-nopay'||action==='report-overdue')render('Outstanding balances');
    else if(action==='report-discounts')render('Billing');
    else if(action==='students')render('Students');
    else if(action==='billing')render('Billing');
    else if(action==='payments')render('Payments');
    else if(action==='debtors'||action==='partial'||action==='nopay'||action==='overdue')render('Outstanding balances');
    else if(action==='paid')render('Students');
    else if(action==='reconciliation')render('Reconciliation');
  }
  document.addEventListener('click',event=>{
    const nav=event.target.closest('[data-view]');if(nav&&!nav.dataset.action){event.preventDefault();render(nav.dataset.view);return;}
    const button=event.target.closest('[data-action]');if(button){runAction(button);return;}
    if(event.target.closest('#install-app')&&deferredInstallPrompt){deferredInstallPrompt.prompt();deferredInstallPrompt.userChoice.then(()=>{deferredInstallPrompt=null;$('#install-app').hidden=true;});}
    if(event.target.closest('#start-blank')){if(confirm('Start a blank school workspace? Current local records will be replaced. Download a backup first if needed.')){state=M.blank();save();viewFilters={year:'',term:'',class:'',item:'',status:'',start:'',end:''};render('Dashboard');toast('Blank workspace created. Set up the school and academic period.');}}
    if(event.target.closest('#reset-demo')){if(confirm('Reset the local workspace to the original fictional sample? Current local changes will be replaced. Export a backup first if needed.')){state=M.demo();save();viewFilters={year:'',term:'',class:'',item:'',status:'',start:'',end:''};render('Dashboard');toast('Fictional demo data restored.');}}
    if(event.target.closest('#mobile-menu'))$('#sidebar').classList.toggle('open');
    if(event.target.closest('#sidebar-toggle')){$('#sidebar').classList.toggle('collapsed');}
    if(event.target.closest('#close-dialog')||event.target.closest('#cancel-dialog'))$('#edit-dialog').close();
    if(event.target.closest('#close-import')||event.target.closest('#cancel-import'))$('#import-dialog').close();
    if(event.target.closest('#apply-import'))loadImport();
    if(event.target.closest('#clear-filters')){viewFilters={year:'',term:'',class:'',item:'',status:'',start:'',end:''};render(currentView);}
  });
  document.addEventListener('change',event=>{
    if(event.target.matches('[data-filter]')){viewFilters[event.target.dataset.filter]=event.target.value;render(currentView);}
    if(event.target.matches('.import-map')){importMappings[event.target.dataset.field]=event.target.value;runImportValidation();}
  });
  document.addEventListener('input',event=>{if(event.target.matches('[data-search="records"]')){const value=event.target.value;render(currentView,value);const box=document.querySelector('[data-search="records"]');box?.focus();box?.setSelectionRange(value.length,value.length);}});
  $('#record-form').addEventListener('submit',event=>{
    event.preventDefault();const form=event.currentTarget;
    try{
      if(form.dataset.type==='Payments'){
        const data=Object.fromEntries(new FormData(form).entries());
        const allocations=[...document.querySelectorAll('[data-allocation]')].filter(input=>input.value!==''&&Number(input.value)>0).map(input=>({chargeId:input.dataset.allocation,amount:Number(input.value)}));
        data.id=`PAY-${String(state.payments.length+1).padStart(4,'0')}`;data.amount=Number(data.amount);
        const result=M.postPayment(state,data,allocations);save();$('#edit-dialog').close();render('Payments');toast(`Receipt saved. ${result.credit?currency(result.credit)+' retained as unallocated credit.':'All receipt value allocated.'}`);
      } else if(form.dataset.type==='Settings'){
        const f=Object.fromEntries(new FormData(form).entries());state.settings={...state.settings,...f};save();$('#edit-dialog').close();render('Settings');toast('School settings saved.');
      } else submitRecord(form);
    }catch(error){$('#form-error').textContent=error.message||'Check the record and try again.';}
  });
  function openSettings(){ $('#dialog-kicker').textContent='SETTINGS';$('#dialog-title').textContent='Edit school settings';$('#dialog-fields').innerHTML=[['schoolName','School / organisation'],['currency','Currency code'],['year','Academic year'],['term','Default term']].map(([name,label])=>`<div class="form-field"><label class="field-label">${label} *</label><input class="field-control" name="${name}" value="${escapeHtml(state.settings[name]||'')}" required></div>`).join('');$('#record-form').dataset.type='Settings';$('#edit-dialog').showModal();}
  window.addEventListener('hashchange',()=>{const view=decodeURIComponent(location.hash.slice(1));if(configs[view]||['Dashboard','Reports','Reconciliation','Imports','Settings','Instructions'].includes(view))render(view);});
  updateSidebar();render('Dashboard');
})();
