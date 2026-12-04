'use strict';
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.SchoolModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const now = new Date().toISOString().slice(0, 10);
  const demo = () => ({
    settings: { schoolName: 'Greenfield Learning Centre', currency: 'NGN', year: '2026/2027', term: 'Term 1' },
    guardians: [
      { id: 'G-1001', name: 'Amina Bello', phone: '08000001001', email: '' },
      { id: 'G-1002', name: 'Tunde Okafor', phone: '08000001002', email: '' },
      { id: 'G-1003', name: 'Zara Nwosu', phone: '08000001003', email: '' }
    ],
    students: [
      { id: 'STU-26001', admissionNo: 'GLC/26/001', name: 'Chika Okafor', guardianId: 'G-1002', class: 'JSS 1', arm: 'A', status: 'Active', year: '2026/2027' },
      { id: 'STU-26002', admissionNo: 'GLC/26/002', name: 'Bola Bello', guardianId: 'G-1001', class: 'JSS 2', arm: 'A', status: 'Active', year: '2026/2027' },
      { id: 'STU-26003', admissionNo: 'GLC/26/003', name: 'Nneka Nwosu', guardianId: 'G-1003', class: 'SSS 1', arm: 'B', status: 'Active', year: '2026/2027' },
      { id: 'STU-26004', admissionNo: 'GLC/26/004', name: 'Damilola Eze', guardianId: '', class: 'JSS 3', arm: 'A', status: 'Active', year: '2026/2027' },
      { id: 'STU-25018', admissionNo: 'GLC/25/018', name: 'Ada Okafor', guardianId: 'G-1002', class: 'JSS 3', arm: 'A', status: 'Active', year: '2026/2027' },
      { id: 'STU-25999', admissionNo: 'GLC/25/999', name: 'Fictional Leaver', guardianId: 'G-1001', class: 'SSS 2', arm: 'A', status: 'Left', year: '2025/2026' }
    ],
    classes: [
      { id: 'JSS 1-A', class: 'JSS 1', arm: 'A', teacher: 'Staff 001' },
      { id: 'JSS 2-A', class: 'JSS 2', arm: 'A', teacher: 'Staff 002' },
      { id: 'JSS 3-A', class: 'JSS 3', arm: 'A', teacher: 'Staff 003' },
      { id: 'SSS 1-B', class: 'SSS 1', arm: 'B', teacher: 'Staff 004' }
    ],
    feeStructure: [
      { id: 'FS-001', year: '2026/2027', term: 'Term 1', class: 'JSS 1', item: 'Tuition', amount: 85000, optional: false },
      { id: 'FS-002', year: '2026/2027', term: 'Term 1', class: 'JSS 1', item: 'Books', amount: 18000, optional: true },
      { id: 'FS-003', year: '2026/2027', term: 'Term 1', class: 'JSS 2', item: 'Tuition', amount: 95000, optional: false },
      { id: 'FS-004', year: '2026/2027', term: 'Term 1', class: 'JSS 2', item: 'Books', amount: 16000, optional: true },
      { id: 'FS-005', year: '2026/2027', term: 'Term 1', class: 'SSS 1', item: 'Tuition', amount: 110000, optional: false },
      { id: 'FS-006', year: '2026/2027', term: 'Term 1', class: 'JSS 3', item: 'Tuition', amount: 90000, optional: false }
    ],
    charges: [
      { id: 'CH-26001-01', studentId: 'STU-26001', year: '2026/2027', term: 'Term 1', classAtBilling: 'JSS 1', item: 'Tuition', amount: 85000, discount: 5000, dueDate: '2026-09-15', status: 'Open' },
      { id: 'CH-26001-02', studentId: 'STU-26001', year: '2026/2027', term: 'Term 1', classAtBilling: 'JSS 1', item: 'Books', amount: 18000, discount: 0, dueDate: '2026-09-15', status: 'Open' },
      { id: 'CH-26002-01', studentId: 'STU-26002', year: '2026/2027', term: 'Term 1', classAtBilling: 'JSS 2', item: 'Tuition', amount: 95000, discount: 0, dueDate: '2026-09-15', status: 'Open' },
      { id: 'CH-26003-01', studentId: 'STU-26003', year: '2026/2027', term: 'Term 1', classAtBilling: 'SSS 1', item: 'Tuition', amount: 110000, discount: 10000, dueDate: '2026-09-15', status: 'Open' },
      { id: 'CH-25018-01', studentId: 'STU-25018', year: '2026/2027', term: 'Term 1', classAtBilling: 'JSS 3', item: 'Tuition', amount: 90000, discount: 0, dueDate: '2026-09-15', status: 'Open' },
      { id: 'CH-26004-01', studentId: 'STU-26004', year: '2026/2027', term: 'Term 1', classAtBilling: 'JSS 3', item: 'Tuition', amount: 78000, discount: 0, dueDate: '2026-10-10', status: 'Open' }
    ],
    payments: [
      { id: 'PAY-001', reference: 'DEMO-REF-1001', date: '2026-09-04', payer: 'Tunde Okafor', guardianId: 'G-1002', amount: 120000, method: 'Transfer', status: 'Posted' },
      { id: 'PAY-002', reference: 'DEMO-REF-1002', date: '2026-09-08', payer: 'Amina Bello', guardianId: 'G-1001', amount: 65000, method: 'Transfer', status: 'Posted' },
      { id: 'PAY-003', reference: 'DEMO-REF-1003', date: '2026-10-03', payer: 'Zara Nwosu', guardianId: 'G-1003', amount: 100000, method: 'Cash', status: 'Posted' },
      { id: 'PAY-004', reference: 'DEMO-REF-1004', date: '2026-11-29', payer: 'Tunde Okafor', guardianId: 'G-1002', amount: 20000, method: 'Transfer', status: 'Posted' },
      { id: 'PAY-005', reference: 'DEMO-REF-1004', date: '2026-11-30', payer: 'Fictional row to review', guardianId: '', amount: 5000, method: 'Transfer', status: 'Review' }
    ],
    allocations: [
      { id: 'AL-001', paymentId: 'PAY-001', chargeId: 'CH-26001-01', amount: 80000 },
      { id: 'AL-002', paymentId: 'PAY-001', chargeId: 'CH-26002-01', amount: 40000 },
      { id: 'AL-003', paymentId: 'PAY-002', chargeId: 'CH-26002-01', amount: 55000 },
      { id: 'AL-004', paymentId: 'PAY-002', chargeId: 'CH-25018-01', amount: 10000 },
      { id: 'AL-005', paymentId: 'PAY-003', chargeId: 'CH-26003-01', amount: 90000 },
      { id: 'AL-006', paymentId: 'PAY-004', chargeId: 'CH-26001-02', amount: 18000 }
    ],
    attendance: [
      { id: 'ATT-001', date: now, studentId: 'STU-26001', status: 'Present' },
      { id: 'ATT-002', date: now, studentId: 'STU-26002', status: 'Absent' },
      { id: 'ATT-003', date: now, studentId: 'STU-26003', status: 'Present' }
    ],
    results: [{ id: 'RES-001', studentId: 'STU-26001', year: '2026/2027', term: 'Term 1', subject: 'Mathematics', score: 78, status: 'Draft' }],
    staff: [
      { id: 'STF-001', name: 'Staff 001', role: 'Class Teacher', status: 'Active' },
      { id: 'STF-002', name: 'Staff 002', role: 'Bursar', status: 'Active' }
    ],
    credits: [{ id: 'CR-001', guardianId: 'G-1002', amount: 40000, reference: 'PAY-001', status: 'Available' }],
    refunds: [],
    reversals: []
  });
  const blank = () => ({
    settings: { schoolName: 'Your School', currency: 'NGN', year: '', term: '' },
    guardians: [], students: [], classes: [], feeStructure: [], charges: [], payments: [], allocations: [],
    attendance: [], results: [], staff: [], credits: [], refunds: [], reversals: []
  });

  const sum = (rows, field) => rows.reduce((total, row) => total + Number(row[field] || 0), 0);
  const studentById = (state, id) => state.students.find(student => student.id === id);
  const validPayments = state => state.payments.filter(payment => payment.status === 'Posted');
  const validAllocations = state => {
    const activePayments = new Set(validPayments(state).map(payment => payment.id));
    const reversed = new Set(state.reversals.map(row => row.paymentId));
    return state.allocations.filter(row => activePayments.has(row.paymentId) && !reversed.has(row.paymentId));
  };
  const allocationTotal = (state, chargeId) => sum(validAllocations(state).filter(row => row.chargeId === chargeId), 'amount');
  const due = charge => ['Waived','Cancelled'].includes(charge.status) ? 0 : Math.max(0, Number(charge.amount || 0) - Number(charge.discount || 0));
  function chargeRows(state, filters = {}) {
    return state.charges.filter(charge => {
      const student = studentById(state, charge.studentId) || {};
      return (!filters.year || charge.year === filters.year) && (!filters.term || charge.term === filters.term) &&
        (!filters.class || charge.classAtBilling === filters.class) && (!filters.studentId || charge.studentId === filters.studentId) &&
        (!filters.item || charge.item === filters.item);
    }).map(charge => {
      const student = studentById(state, charge.studentId) || {};
      const paid = allocationTotal(state, charge.id);
      const overdueDays = charge.dueDate < now && paid < due(charge) ? Math.max(0, Math.floor((Date.parse(`${now}T00:00:00Z`) - Date.parse(`${charge.dueDate}T00:00:00Z`)) / 86400000)) : 0;
      const ageBucket = overdueDays ? overdueDays <= 30 ? '1–30 days' : overdueDays <= 60 ? '31–60 days' : overdueDays <= 90 ? '61–90 days' : '90+ days' : 'Not overdue';
      return { ...charge, studentName: student.name || 'Unknown student', admissionNo: student.admissionNo || '', billed: due(charge), paid, balance: Math.max(0, due(charge) - paid), paymentStatus: paid >= due(charge) && due(charge) > 0 ? 'Paid' : paid > 0 ? 'Part paid' : 'No payment', overdue: Boolean(overdueDays), overdueDays, ageBucket };
    });
  }
  function paymentRows(state) {
    return validPayments(state).map(payment => {
      const allocations = validAllocations(state).filter(row => row.paymentId === payment.id);
      const allocated = sum(allocations, 'amount');
      const refunded = sum(state.refunds.filter(row => row.paymentId === payment.id && row.status === 'Posted'), 'amount');
      return { ...payment, allocated, refund: refunded, net: payment.amount - refunded, unallocated: Math.max(0, payment.amount - allocated - refunded), allocations };
    });
  }
  function dashboard(state, filters = {}) {
    let charges = chargeRows(state, { year: filters.year, term: filters.term, class: filters.class, item: filters.item });
    if (filters.status) charges = charges.filter(row => filters.status === 'Overdue' ? row.overdue : row.paymentStatus === filters.status);
    const payrows = paymentRows(state).filter(payment => (!filters.start || payment.date >= filters.start) && (!filters.end || payment.date <= filters.end));
    const billed = sum(charges, 'billed');
    const collected = sum(payrows, 'net');
    const balance = sum(charges, 'balance');
    const active = state.students.filter(student => student.status === 'Active');
    const byStudent = new Map(active.map(student => [student.id, { billed: 0, paid: 0 }]));
    for (const charge of charges) if (byStudent.has(charge.studentId)) {
      const row = byStudent.get(charge.studentId); row.billed += charge.billed; row.paid += charge.paid;
    }
    const fullyPaid = [...byStudent.values()].filter(row => row.billed > 0 && row.paid >= row.billed).length;
    const partial = [...byStudent.values()].filter(row => row.paid > 0 && row.paid < row.billed).length;
    const noPay = [...byStudent.values()].filter(row => row.billed > 0 && row.paid === 0).length;
    const unallocated = sum(payrows, 'unallocated') + sum(state.credits.filter(row => row.status === 'Available' && !state.payments.some(payment => payment.reference === row.reference)), 'amount');
    const collections = payrows.reduce((groups, payment) => ((groups[payment.date] ||= []).push(payment), groups), {});
    const weekStart = new Date(`${now}T00:00:00.000Z`);
    weekStart.setUTCDate(weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7));
    const weekStartIso = weekStart.toISOString().slice(0, 10);
    const monthStartIso = `${now.slice(0, 7)}-01`;
    return {
      activeStudents: active.length, billed, collected, balance, collectionRate: billed ? Math.max(0, collected - unallocated) / billed : 0,
      fullyPaid, partial, noPay, overdue: sum(charges.filter(row => row.overdue), 'balance'), unallocated,
      discounts: sum(state.charges, 'discount'), paymentsToday: sum(payrows.filter(row => row.date === now), 'net'),
      paymentsThisWeek: sum(payrows.filter(row => row.date >= weekStartIso && row.date <= now), 'net'),
      paymentsThisMonth: sum(payrows.filter(row => row.date >= monthStartIso && row.date <= now), 'net'),
      classCollections: groupBy(state, charges, 'classAtBilling', 'paid'), termCollections: groupBy(state, charges, 'term', 'paid'),
      dailyCollections: Object.entries(collections).map(([date, rows]) => ({ date, total: sum(rows, 'net') })).sort((a,b) => a.date.localeCompare(b.date)),
      exceptions: validate(state).filter(row => row.status === 'FAIL').length, charges
    };
  }
  function groupBy(state, rows, key, value) {
    const grouped = {};
    for (const row of rows) grouped[row[key]] = (grouped[row[key]] || 0) + Number(row[value] || 0);
    return Object.entries(grouped).map(([label, total]) => ({ label, total }));
  }
  function validate(state) {
    const checks = [];
    const duplicate = (rows, field) => {
      const seen = new Set(); const dup = new Set();
      rows.forEach(row => { const value = String(row[field] || '').trim(); if (value && seen.has(value)) dup.add(value); seen.add(value); });
      return [...dup];
    };
    const duplicateAdmissions = duplicate(state.students, 'admissionNo');
    const duplicateRefs = duplicate(state.payments, 'reference');
    checks.push({ check: 'Unique Student IDs', status: duplicate(state.students, 'id').length ? 'FAIL' : 'PASS', note: 'Student ID is the primary key.' });
    checks.push({ check: 'Unique admission numbers', status: duplicateAdmissions.length ? 'FAIL' : 'PASS', note: duplicateAdmissions.join(', ') || 'No duplicates.' });
    checks.push({ check: 'Unique payment references', status: duplicateRefs.length ? 'FAIL' : 'PASS', note: duplicateRefs.join(', ') || 'No duplicates.' });
    checks.push({ check: 'Required student fields and class', status: state.students.some(student => student.status === 'Active' && (!student.admissionNo || !student.name || !student.class)) ? 'FAIL' : 'PASS', note: 'Active students should have an admission number, name and current class.' });
    checks.push({ check: 'Student guardian references', status: state.students.some(student => student.guardianId && !state.guardians.some(guardian => guardian.id === student.guardianId)) ? 'FAIL' : 'PASS', note: 'Blank guardian links need review when school policy requires a contact.' });
    checks.push({ check: 'Payments linked to known students/guardians', status: state.payments.some(payment => payment.guardianId && !state.guardians.some(guardian => guardian.id === payment.guardianId)) ? 'FAIL' : 'PASS', note: 'Review payment payer links.' });
    checks.push({ check: 'Charges linked to students', status: state.charges.some(charge => !studentById(state, charge.studentId)) ? 'FAIL' : 'PASS', note: 'No unidentified charged students.' });
    checks.push({ check: 'Fee items mapped to schedules', status: state.charges.some(charge => !state.feeStructure.some(fee => fee.year === charge.year && fee.term === charge.term && fee.class === charge.classAtBilling && fee.item.toLowerCase() === charge.item.toLowerCase())) ? 'FAIL' : 'PASS', note: 'Map or review any charge not found in the fee schedule.' });
    checks.push({ check: 'Non-negative charge/payment amounts', status: [...state.charges, ...state.payments].some(row => Number(row.amount) < 0) ? 'FAIL' : 'PASS', note: 'Negative amounts need a separately linked refund or reversal.' });
    checks.push({ check: 'Payment allocation ≤ receipt amount', status: validPayments(state).some(payment => sum(validAllocations(state).filter(row => row.paymentId === payment.id), 'amount') > payment.amount) ? 'FAIL' : 'PASS', note: 'Any excess remains as visible unallocated credit.' });
    checks.push({ check: 'Allocation references exist', status: validAllocations(state).some(row => !state.charges.some(charge => charge.id === row.chargeId)) ? 'FAIL' : 'PASS', note: 'Remove or map broken references.' });
    checks.push({ check: 'Valid dates', status: state.payments.some(row => !isDate(row.date)) || state.charges.some(row => !isDate(row.dueDate)) ? 'FAIL' : 'PASS', note: 'Required payment and due dates must be valid ISO dates.' });
    checks.push({ check: 'Payment does not exceed outstanding', status: state.payments.some(payment => sum(validAllocations(state).filter(row => row.paymentId === payment.id), 'amount') > payment.amount) ? 'FAIL' : 'PASS', note: 'Unallocated balance is retained for review.' });
    return checks;
  }
  const isDate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  function postPayment(state, payment, allocations) {
    if (!payment.id || !payment.reference || !isDate(payment.date) || Number(payment.amount) <= 0) throw new Error('Enter a unique payment ID and reference, a valid date, and a positive amount.');
    if (state.payments.some(row => row.reference.toLowerCase() === payment.reference.toLowerCase())) throw new Error('Duplicate payment reference. Review the source before saving.');
    const allocationSum = sum(allocations, 'amount');
    if (allocationSum > Number(payment.amount)) throw new Error('Allocation exceeds receipt amount. The remaining amount must stay as unallocated credit.');
    for (const allocation of allocations) {
      const charge = state.charges.find(row => row.id === allocation.chargeId);
      if (!charge || Number(allocation.amount) <= 0) throw new Error('Choose a valid fee charge and positive allocation amount.');
      if (Number(allocation.amount) > due(charge) - allocationTotal(state, charge.id)) throw new Error('Allocation exceeds this fee balance. Record excess as unallocated credit for review.');
    }
    state.payments.push({ ...payment, amount: Number(payment.amount), status: 'Posted' });
    state.allocations.push(...allocations.map((row, i) => ({ ...row, id: `${payment.id}-AL-${i + 1}`, paymentId: payment.id, amount: Number(row.amount) })));
    const credit = Number(payment.amount) - allocationSum;
    if (credit > 0) state.credits.push({ id: `${payment.id}-CR`, guardianId: payment.guardianId || '', amount: credit, reference: payment.reference, status: 'Available' });
    return { credit, allocated: allocationSum };
  }
  function parseCsv(text) {
    const rows = []; let row = []; let value = ''; let quote = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"' && quote && text[i + 1] === '"') { value += '"'; i++; }
      else if (c === '"') quote = !quote;
      else if (c === ',' && !quote) { row.push(value); value = ''; }
      else if ((c === '\n' || c === '\r') && !quote) { if (c === '\r' && text[i + 1] === '\n') i++; row.push(value); if (row.some(cell => cell !== '')) rows.push(row); row = []; value = ''; }
      else value += c;
    }
    if (value || row.length) { row.push(value); rows.push(row); }
    return rows;
  }
  function xmlValue(value) {
    return String(value || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  }
  async function readXlsx(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) throw new Error('This is not a readable XLSX workbook.');
    const count = view.getUint16(end + 10, true);
    const directoryOffset = view.getUint32(end + 16, true);
    const files = new Map();
    let position = directoryOffset;
    for (let i = 0; i < count; i++) {
      if (view.getUint32(position, true) !== 0x02014b50) throw new Error('The XLSX file directory is damaged.');
      const method = view.getUint16(position + 10, true);
      const compressedSize = view.getUint32(position + 20, true);
      const nameLength = view.getUint16(position + 28, true);
      const extraLength = view.getUint16(position + 30, true);
      const commentLength = view.getUint16(position + 32, true);
      const localOffset = view.getUint32(position + 42, true);
      const name = new TextDecoder().decode(bytes.slice(position + 46, position + 46 + nameLength));
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      files.set(name, { method, data: bytes.slice(dataStart, dataStart + compressedSize) });
      position += 46 + nameLength + extraLength + commentLength;
    }
    async function readEntry(name) {
      const entry = files.get(name);
      if (!entry) return '';
      if (entry.method === 0) return new TextDecoder().decode(entry.data);
      if (entry.method !== 8 || typeof DecompressionStream !== 'function') throw new Error('This XLSX compression method is not supported in this browser.');
      const stream = new Blob([entry.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new TextDecoder().decode(await new Response(stream).arrayBuffer());
    }
    const workbookXml = await readEntry('xl/workbook.xml');
    const relationsXml = await readEntry('xl/_rels/workbook.xml.rels');
    const sheetMatch = workbookXml.match(/<sheet\b([^>]*\br:id="([^"]+)"[^>]*)\/?\s*>/);
    if (!sheetMatch) throw new Error('No worksheet was found in this XLSX workbook.');
    const relation = [...relationsXml.matchAll(/<Relationship\b([^>]*)\/?\s*>/g)].find(([, attrs]) => new RegExp(`\\bId="${sheetMatch[2]}"`).test(attrs));
    if (!relation) throw new Error('The first worksheet reference is missing from this XLSX workbook.');
    const target = xmlValue(relation[1].match(/\bTarget="([^"]+)"/)?.[1] || '');
    const sheetPath = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
    const normalizedPath = sheetPath.split('/').reduce((parts, part) => part === '..' ? parts.slice(0, -1) : part === '.' ? parts : [...parts, part], []).join('/');
    const sheetXml = await readEntry(normalizedPath);
    if (!sheetXml) throw new Error('The first worksheet could not be read.');
    const sharedXml = await readEntry('xl/sharedStrings.xml');
    const sharedStrings = [...sharedXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(([, item]) => [...item.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(([, text]) => xmlValue(text)).join(''));
    const stylesXml = await readEntry('xl/styles.xml');
    const numberFormats = Object.fromEntries([...stylesXml.matchAll(/<numFmt\b([^>]*)\/?\s*>/g)].map(([, attrs]) => [attrs.match(/\bnumFmtId="(\d+)"/)?.[1], attrs.match(/\bformatCode="([^"]*)"/)?.[1] || '']));
    const xfs = stylesXml.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1] || '';
    const dateStyles = [...xfs.matchAll(/<xf\b([^>]*)\/?\s*>/g)].map(([, attrs]) => {
      const id = Number(attrs.match(/\bnumFmtId="(\d+)"/)?.[1] || 0);
      const format = numberFormats[id] || '';
      return [14,15,16,17,18,19,20,21,22,45,46,47].includes(id) || /[dmy]/i.test(format.replace(/"[^"]*"|\\./g, ''));
    });
    const date1904 = /<workbookPr\b[^>]*\bdate1904="1"/.test(workbookXml);
    const excelDate = serial => {
      const milliseconds = Date.UTC(date1904 ? 1904 : 1899, date1904 ? 0 : 11, date1904 ? 1 : 30) + Number(serial) * 86400000;
      return new Date(milliseconds).toISOString().slice(0, 10);
    };
    const colIndex = reference => [...reference.match(/^[A-Z]+/i)[0].toUpperCase()].reduce((total, char) => total * 26 + char.charCodeAt(0) - 64, 0) - 1;
    const output = [];
    for (const [, rowXml] of sheetXml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const [, attrs, content] of rowXml.matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
        const reference = attrs.match(/\br="([A-Z]+\d+)"/i)?.[1];
        if (!reference) continue;
        const index = colIndex(reference);
        const type = attrs.match(/\bt="([^"]+)"/)?.[1] || '';
        const style = Number(attrs.match(/\bs="(\d+)"/)?.[1] || 0);
        const raw = content.match(/<v\b[^>]*>([\s\S]*?)<\/v>/)?.[1] || '';
        let value = type === 'inlineStr'
          ? [...content.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(([, text]) => xmlValue(text)).join('')
          : type === 's' ? (sharedStrings[Number(raw)] || '') : xmlValue(raw);
        if (type === 'b') value = raw === '1' ? 'TRUE' : 'FALSE';
        else if (!type && raw !== '' && dateStyles[style]) value = excelDate(raw);
        row[index] = value;
      }
      output.push(row.map(value => value ?? ''));
    }
    while (output.length && output.at(-1).every(value => value === '')) output.pop();
    return output;
  }
  function validateStudentImport(state, rows) {
    const seenIds = new Set(state.students.map(row => row.id));
    const seenAdm = new Set(state.students.map(row => row.admissionNo.toLowerCase()));
    return rows.map((row, index) => {
      const errors = [];
      if (!row.id) errors.push('Missing Student ID');
      else if (seenIds.has(row.id)) errors.push('Duplicate Student ID');
      if (!row.admissionNo) errors.push('Missing admission number');
      else if (seenAdm.has(row.admissionNo.toLowerCase())) errors.push('Duplicate admission number');
      if (!row.name) errors.push('Missing student name');
      if (!row.class) errors.push('Missing class');
      if (row.guardianId && !state.guardians.some(guardian => guardian.id === row.guardianId)) errors.push('Unknown guardian ID');
      if (row.dateOfBirth && !isDate(row.dateOfBirth)) errors.push('Invalid date');
      if (row.feeAmount && Number(row.feeAmount) < 0) errors.push('Negative fee amount');
      if (row.feeItem && !state.feeStructure.some(fee => fee.item.toLowerCase() === row.feeItem.toLowerCase())) errors.push('Unmatched fee item');
      if (row.id) seenIds.add(row.id);
      if (row.admissionNo) seenAdm.add(row.admissionNo.toLowerCase());
      return { row: index + 2, errors, status: errors.length ? 'FAIL' : 'PASS' };
    });
  }
  return { demo, blank, sum, due, chargeRows, paymentRows, dashboard, validate, postPayment, parseCsv, readXlsx, validateStudentImport, isDate };
});
