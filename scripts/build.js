'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assets = ['index.html','404.html','product.html','support.html','payment-success.html','campus-bursary.html','campus-documents.html','campus-documents.css','campus-documents-release.json','styles.css','app.js','site.js','products.js','catalog-loader.js','purchase.js','campus-preview.js','robots.txt','sitemap.xml'];
const output = path.resolve(__dirname, '../public');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const file of assets) fs.copyFileSync(path.resolve(__dirname, '..', file), path.join(output, file));
fs.copyFileSync(path.resolve(__dirname, '../site.js'), path.join(output, 'site.js'));
const images = ['bgm-guides-mockup','business-prompts','ai-side-hustles','remote-jobs','scholarships','upwork','five-guide-bundle','collections-bank','campus-bursary-a','campus-bursary-b','campus-bursary-full-excel','batch-and-balance','school-fee-reconciliation','aluminium-job-costing','bakery-recipe-costing','contractor-cash-flow-planner-mockup','drinks-stock-customer-book-mockup-v2','rental-income-arrears-ledger-mockup-v2'];
fs.mkdirSync(path.join(output, 'assets'), { recursive: true });
fs.copyFileSync(path.resolve(__dirname, '../assets/questionnaire-data-checking-mockup-v1.png'), path.join(output, 'assets', 'questionnaire-data-checking-mockup-v1.png'));
for (const name of images) fs.copyFileSync(path.resolve(__dirname, '../assets', name + '.jpg'), path.join(output, 'assets', name + '.jpg'));
fs.copyFileSync(path.resolve(__dirname, '../assets/campus-documents-pdf-mockup-v0.1.1.png'), path.join(output, 'assets/campus-documents-pdf-mockup-v0.1.1.png'));
for (const name of ['paint-job-ledger-mockup','rent-clear-mockup']) fs.copyFileSync(path.resolve(__dirname, '../assets', name + '.png'), path.join(output, 'assets', name + '.png'));
fs.copyFileSync(path.resolve(__dirname, '../assets/nigeria-small-employer-payroll-mockup-v1.png'), path.join(output, 'assets', 'nigeria-small-employer-payroll-mockup-v1.png'));
fs.copyFileSync(path.resolve(__dirname, '../assets/payroll-sample-payslip.png'), path.join(output, 'assets', 'payroll-sample-payslip.png'));
for (const file of ['client-pack-assembler-mockup.png', 'furniture-quote-invoice-mockup.png', 'sales-settlement-reconciler-mockup.png', 'sales-to-bank-reconciliation-assistant-mockup.png', 'social-seller-bookkeeping.jpg', 'training-certificate-generator-v1.1.0.png']) {
  fs.copyFileSync(path.resolve(__dirname, '../assets', file), path.join(output, 'assets', file));
}
const sampleDir = path.join(output, 'assets', 'campus-documents-samples');
fs.mkdirSync(sampleDir, { recursive: true });
for (const name of ['receipt', 'statement', 'voucher']) fs.copyFileSync(path.resolve(__dirname, '../assets/campus-documents-samples', name + '.pdf'), path.join(sampleDir, name + '.pdf'));
console.log(`Built ${assets.length} public assets. Server code, SQL, tests and documentation are excluded.`);
