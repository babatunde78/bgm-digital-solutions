'use strict';

const register = require('../config/seo-keyword-register.json');
const { validateKeywordRegister, keywordOverlapWarnings } = require('../lib/seo-keyword-register');

const errors = validateKeywordRegister(register);
const warnings = keywordOverlapWarnings(register.records);
if (errors.length) {
  process.stderr.write(errors.join('\n') + '\n');
  process.exitCode = 1;
} else {
  process.stdout.write('Validated ' + register.records.length + ' draft keyword records.\n');
  for (const warning of warnings) {
    process.stdout.write('Review possible overlap: ' + (warning.group || warning.phrase) + ' (' + warning.records.length + ' pages).\n');
  }
}
