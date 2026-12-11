'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const growthCore = require('../lib/growth-intelligence');

test('dashboard demo is clearly synthetic, renders its modules and never calls the live API', () => {
  const dom = new JSDOM(fs.readFileSync('growth-intelligence.html', 'utf8'), { url: 'https://store.example/growth-intelligence.html', runScripts: 'outside-only' });
  dom.window.BgmGrowth = growthCore;
  dom.window.fetch = () => { throw new Error('Demo must not fetch live data.'); };
  dom.window.eval(fs.readFileSync('growth-intelligence.js', 'utf8'));
  dom.window.document.querySelector('#demo-button').click();
  const { document } = dom.window;
  assert.equal(document.querySelector('#dashboard').hidden, false);
  assert.match(document.querySelector('#mode-badge').textContent, /Synthetic demo/);
  assert.match(document.querySelector('#data-notice').textContent, /synthetic examples/);
  assert.equal(document.querySelectorAll('#kpis .kpi').length, 12);
  assert.match(document.querySelector('#product-rows').textContent, /Sample payroll workbook/);
  dom.window.close();
});
