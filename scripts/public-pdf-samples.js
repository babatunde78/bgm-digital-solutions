'use strict';
const fs = require('node:fs');
const path = require('node:path');

const directory = 'assets/product-samples';
const source = path.resolve(__dirname, '..', directory);
module.exports = fs.existsSync(source) ? fs.readdirSync(source, { withFileTypes: true })
  .filter(entry => entry.isFile() && /^[a-z0-9]+(?:-[a-z0-9]+)*\.pdf$/.test(entry.name))
  .map(entry => directory + '/' + entry.name) : [];
