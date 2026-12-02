'use strict';
const { isDeepStrictEqual } = require('node:util');
const definitions = require('../lib/product-import.json');
const { getProduct } = require('../lib/catalog');
const { quote } = require('../lib/campus-pricing');
const { siteUrl } = require('../lib/config');
const storage = require('../lib/storage');

async function publicCatalogue() {
  const response = await fetch(siteUrl() + '/api/catalog', { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error('Public catalogue request failed.');
  const { products } = await response.json();
  if (!Array.isArray(products)) throw new Error('Invalid public catalogue.');
  return products;
}

async function checkProductLaunch(id, dependencies = { getProduct, publicCatalogue, storage }) {
  const definition = definitions.find(product => product.id === id);
  const approvedAmounts = definition?.campusPackage
    ? { NGN: quote(definition.campusPackage).firstYearKobo }
    : definition?.amounts;
  const issues = [];
  const [record, publicResult] = await Promise.allSettled([
    dependencies.getProduct(id), dependencies.publicCatalogue()
  ]);
  const product = record.status === 'fulfilled' ? record.value : null;
  if (!approvedAmounts) issues.push('Approved price is missing from the release definitions.');
  if (record.status === 'rejected') issues.push('Catalogue record could not be checked.');
  else if (!product) issues.push('Catalogue record is missing.');
  else {
    if (product.status !== 'published') issues.push('Catalogue record is not published.');
    if (approvedAmounts && !isDeepStrictEqual(product.amounts, approvedAmounts)) {
      issues.push('Catalogue price differs from the approved price.');
    }
    if (product.delivery_ready !== true || product.assets.length !== product.blob_pathnames?.length) {
      issues.push('Catalogue delivery is not configured correctly.');
    }
  }

  const expectedFiles = definition?.blob_pathnames || [];
  if (product && expectedFiles.length && !isDeepStrictEqual(product.assets, expectedFiles)) {
    issues.push('Catalogue files differ from the release definition.');
  }
  const files = product?.assets?.length ? product.assets : expectedFiles;
  if (!files.length) issues.push('No private buyer files are configured.');
  const fileResults = await Promise.allSettled(files.map(async path => {
    const file = await dependencies.storage.head(path);
    if (!new URL(file.url).hostname.endsWith('.private.blob.vercel-storage.com') || file.size <= 0) {
      throw new Error('File is not in private storage or is empty.');
    }
    const result = await dependencies.storage.get(path);
    if (result?.statusCode !== 200 || !result.stream) throw new Error('Private file is unreadable.');
    const reader = result.stream.getReader();
    try {
      const first = await reader.read();
      if (first.done || !first.value?.byteLength) throw new Error('Private file is empty.');
    } finally {
      await reader.cancel();
    }
  }));
  fileResults.forEach((result, index) => {
    if (result.status === 'rejected') issues.push(`Private file ${index + 1} could not be verified.`);
  });

  if (publicResult.status === 'rejected') issues.push('Public catalogue could not be checked.');
  else {
    const listing = publicResult.value.find(item => item?.id === id);
    if (!listing) issues.push('Product is missing from the public catalogue.');
    else {
      if (approvedAmounts && !isDeepStrictEqual(listing.amounts, approvedAmounts)) {
        issues.push('Public catalogue price differs from the approved price.');
      }
      if (listing.paymentEnabled !== true) issues.push('Checkout is unavailable in the public catalogue.');
    }
  }

  return { id, ready: issues.length === 0, verifiedFiles: fileResults.filter(result => result.status === 'fulfilled').length, issues };
}

if (require.main === module) {
  const [id, ...extra] = process.argv.slice(2);
  if (!id || extra.length || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    process.stderr.write('Usage: node --env-file-if-exists=.env.local scripts/check-product-launch.js PRODUCT_ID\n');
    process.exitCode = 2;
  } else {
    checkProductLaunch(id).then(report => {
      process.stdout.write(JSON.stringify(report, null, 2) + '\n');
      if (!report.ready) process.exitCode = 1;
    }).catch(() => {
      process.stderr.write('The product launch check could not be completed.\n');
      process.exitCode = 1;
    });
  }
}

module.exports = { checkProductLaunch };
