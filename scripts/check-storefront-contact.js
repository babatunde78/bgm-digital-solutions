'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const pages = ['index.html', '404.html', 'product.html', 'support.html', 'payment-success.html', 'campus-bursary.html', 'campus-documents.html', 'products.js'];
for (const file of pages) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  assert.doesNotMatch(source, /badmurs0@gmail\.com|https?:\/\/github\.com\/babatunde78\b/i, `Outdated public contact link in ${file}`);
}

const homepage = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
for (const href of [
  'mailto:bgmsolutionsdigital@gmail.com',
  'https://mursbad.gumroad.com/',
  'https://selar.com/m/babatunde-olaniyigbadamosi',
  'https://payhip.com/BusinessGrowthManagementDigitalSolutions'
]) {
  assert.ok(homepage.includes(`href="${href}"`), `Missing homepage link: ${href}`);
}
