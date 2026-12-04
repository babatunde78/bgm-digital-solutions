'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assets = ['index.html','404.html','product.html','support.html','payment-success.html','campus-bursary.html','campus-documents.html','campus-documents.css','campus-documents-release.json','rent-owner-statement-sample.html','styles.css','app.js','site.js','products.js','catalog-loader.js','purchase.js','campus-preview.js','robots.txt','sitemap.xml','services.js','services.css'];
const output = path.resolve(__dirname, '../public');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const file of assets) fs.copyFileSync(path.resolve(__dirname, '..', file), path.join(output, file));
fs.copyFileSync(path.resolve(__dirname, '../site.js'), path.join(output, 'site.js'));
const imageDirectory = path.resolve(__dirname, '../assets');
const publicImages = path.join(output, 'assets');
fs.mkdirSync(publicImages, { recursive: true });
const imageFiles = new Set([
  'bgm-guides-mockup.jpg','business-prompts.jpg','ai-side-hustles.jpg','remote-jobs.jpg','scholarships.jpg','upwork.jpg','five-guide-bundle.jpg','collections-bank.jpg',
  'campus-bursary-a.jpg','campus-bursary-b.jpg','campus-bursary-full-excel.jpg','batch-and-balance.jpg'
]);
const appSource = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');
const presentationMap = appSource.match(/const presentations = \{([\s\S]*?)\n\};/);
if (!presentationMap) throw new Error('Product presentations map is missing from app.js.');
for (const [, image, extension] of presentationMap[1].matchAll(/image: '([^']+)'(?:, extension: '([^']+)')?/g)) {
  imageFiles.add(`${image}.${extension || 'jpg'}`);
}
const previewMap = appSource.match(/const campusDashboardPreviews = \{([\s\S]*?)\n\};/);
if (previewMap) {
  for (const [, file] of previewMap[1].matchAll(/: \['([^']+\.jpg)'/g)) imageFiles.add(file);
}
imageFiles.add('payroll-sample-payslip.png');
for (const file of imageFiles) {
  const source = path.join(imageDirectory, file);
  if (!fs.existsSync(source)) throw new Error(`Mapped product image is missing: ${file}`);
  fs.copyFileSync(source, path.join(publicImages, file));
}
const sampleDir = path.join(output, 'assets', 'campus-documents-samples');
fs.mkdirSync(sampleDir, { recursive: true });
for (const name of ['receipt', 'statement', 'voucher']) fs.copyFileSync(path.resolve(__dirname, '../assets/campus-documents-samples', name + '.pdf'), path.join(sampleDir, name + '.pdf'));
for (const [file, html] of require('./service-pages').generate()) {
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
}
fs.copyFileSync(path.resolve(__dirname, '../assets/service-invoice-example.pdf'), path.join(publicImages, 'service-invoice-example.pdf'));
console.log(`Built ${assets.length} public assets. Server code, SQL, tests and documentation are excluded.`);
