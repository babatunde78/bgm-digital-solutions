import { createHash, createDecipheriv } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { BlobNotFoundError, get, head, put } from '@vercel/blob';

const require = createRequire(import.meta.url);
const { query } = require('../lib/db');
const definition = require('../lib/product-import.json').find(product => product.id === 'budget-cashflow-planning');
const pathname = definition.blob_pathnames[0];
const packageHash = '29053fedea9960ef0ac382c0f1adda2b246bb547e4cb09abc1050c56d785edd3';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

async function readPrivatePackage(options) {
  const result = await get(pathname, { ...options, access: 'private', useCache: false });
  if (result?.statusCode !== 200 || !result.stream) throw new Error('Private file read-back failed.');
  const digest = createHash('sha256');
  const chunks = [];
  const reader = result.stream.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      digest.update(value);
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return { bytes: Buffer.concat(chunks), hash: digest.digest('hex') };
}

async function main() {
  const encodedKey = process.env.BUDGET_CASHFLOW_PACKAGE_KEY;
  const options = process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN
    ? { storeId: process.env.BLOB_STORE_ID, oidcToken: process.env.VERCEL_OIDC_TOKEN }
    : process.env.BLOB_READ_WRITE_TOKEN ? { token: process.env.BLOB_READ_WRITE_TOKEN } : null;
  const missing = [
    ['BUDGET_CASHFLOW_PACKAGE_KEY', encodedKey],
    ['BLOB_STORE_ID and VERCEL_OIDC_TOKEN or BLOB_READ_WRITE_TOKEN', options],
    ['SUPABASE_URL', process.env.SUPABASE_URL],
    ['SUPABASE_SERVICE_ROLE_KEY', process.env.SUPABASE_SERVICE_ROLE_KEY]
  ].filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) throw new Error(`Release environment is incomplete: ${missing.join(', ')}.`);

  const encrypted = readFileSync(new URL('./.product-release/budget-cashflow-planning.zip.enc', import.meta.url));
  const key = Buffer.from(encodedKey, 'base64');
  if (key.length !== 32 || encrypted.length < 28) throw new Error('Encrypted package is incomplete.');
  const decipher = createDecipheriv('aes-256-gcm', key, encrypted.subarray(0, 12));
  decipher.setAuthTag(encrypted.subarray(12, 28));
  let bytes;
  try {
    bytes = Buffer.concat([decipher.update(encrypted.subarray(28)), decipher.final()]);
  } catch {
    throw new Error('Encrypted package could not be opened.');
  }
  if (bytes.readUInt32LE(0) !== 0x04034b50 || sha256(bytes) !== packageHash) {
    throw new Error('Buyer package checksum did not match.');
  }

  let existing;
  try {
    existing = await head(pathname, { ...options, abortSignal: AbortSignal.timeout(120000) });
  } catch (error) {
    if (!(error instanceof BlobNotFoundError)) throw error;
  }
  if (!existing) {
    await put(pathname, bytes, {
      ...options,
      abortSignal: AbortSignal.timeout(120000),
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: 'application/zip'
    });
  }
  const stored = await readPrivatePackage({ ...options, abortSignal: AbortSignal.timeout(120000) });
  if (stored.hash !== packageHash || stored.bytes.length !== bytes.length) {
    throw new Error('Private package checksum mismatch.');
  }

  const rows = await query(`products?id=eq.${encodeURIComponent(definition.id)}&select=id,name,amounts,status,delivery_ready,blob_pathnames`);
  const row = rows[0];
  if (rows.length > 1) throw new Error('Catalogue product ID is not unique.');
  if (row && (row.name !== definition.name || JSON.stringify(row.amounts) !== JSON.stringify(definition.amounts) ||
      JSON.stringify(row.blob_pathnames) !== JSON.stringify(definition.blob_pathnames))) {
    throw new Error('Existing catalogue product does not match this release.');
  }
  if (!row) {
    await query('products?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify([{ ...definition, status: 'published', delivery_ready: true }])
    });
  } else if (row.status !== 'published' || row.delivery_ready !== true) {
    await query(`products?id=eq.${encodeURIComponent(definition.id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ status: 'published', delivery_ready: true })
    });
  }
  const published = await query(`products?id=eq.${encodeURIComponent(definition.id)}&select=id,status,delivery_ready,amounts,blob_pathnames`);
  if (published.length !== 1 || published[0].status !== 'published' || published[0].delivery_ready !== true ||
      JSON.stringify(published[0].amounts) !== JSON.stringify(definition.amounts) ||
      JSON.stringify(published[0].blob_pathnames) !== JSON.stringify(definition.blob_pathnames)) {
    throw new Error('Published catalogue record did not verify.');
  }
  process.stdout.write('Private buyer package and published catalogue record verified.\n');
}

main().catch(error => {
  process.stderr.write(`${error?.name || 'Error'}: release stopped (${error?.message || 'unknown failure'}).\n`);
  process.exitCode = 1;
});
