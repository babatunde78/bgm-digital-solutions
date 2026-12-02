import { createHash, createDecipheriv } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { BlobNotFoundError, get, head, put } from "@vercel/blob";

const require = createRequire(import.meta.url);
const { query } = require("../lib/db");
const definition = require("../lib/product-import.json").find(product => product.id === "interactive-sales-business-performance-tracker");
const pathname = definition.blob_pathnames[0];
const expectedHash = "71dc912be8f488962ee272469eda266a6a2bcf0d17d2020b1dbf6a3596ddf341";
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

async function main() {
  const encodedKey = process.env.SALES_TRACKER_PACKAGE_KEY;
  const auth = process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN
    ? { storeId: process.env.BLOB_STORE_ID, oidcToken: process.env.VERCEL_OIDC_TOKEN }
    : process.env.BLOB_READ_WRITE_TOKEN ? { token: process.env.BLOB_READ_WRITE_TOKEN } : null;
  if (!encodedKey || !auth || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Release environment is incomplete.");
  }

  const encrypted = readFileSync(new URL("./.product-release/sales-package.zip.enc", import.meta.url));
  const key = Buffer.from(encodedKey, "base64");
  if (key.length !== 32 || encrypted.length < 28) throw new Error("Encrypted package is incomplete.");
  const decipher = createDecipheriv("aes-256-gcm", key, encrypted.subarray(0, 12));
  decipher.setAuthTag(encrypted.subarray(12, 28));
  let bytes;
  try { bytes = Buffer.concat([decipher.update(encrypted.subarray(28)), decipher.final()]); }
  catch { throw new Error("Encrypted package could not be opened."); }
  if (bytes.readUInt32LE(0) !== 0x04034b50 || sha256(bytes) !== expectedHash) {
    throw new Error("Buyer package checksum did not match.");
  }

  const select = `products?id=eq.${definition.id}&select=id,name,category,short,description,features,amounts,status,delivery_ready,blob_pathnames`;
  const same = row => row && ["id", "name", "category", "short", "description", "features", "amounts", "blob_pathnames"]
    .every(field => JSON.stringify(row[field]) === JSON.stringify(definition[field]));
  const existing = (await query(select))[0];
  if (existing && (!same(existing) || !["draft", "published"].includes(existing.status))) {
    throw new Error("Existing catalogue record does not match the release.");
  }

  const options = { ...auth, access: "private", abortSignal: AbortSignal.timeout(120000) };
  let metadata;
  try { metadata = await head(pathname, options); }
  catch (error) { if (!(error instanceof BlobNotFoundError)) throw error; }
  if (!metadata) {
    await put(pathname, bytes, { ...options, addRandomSuffix: false, allowOverwrite: false, contentType: "application/zip" });
    metadata = await head(pathname, options);
  }
  if (metadata.size !== bytes.length || !new URL(metadata.url).hostname.endsWith(".private.blob.vercel-storage.com")) {
    throw new Error("Private Blob metadata did not match the package.");
  }
  const asset = await get(pathname, { ...options, useCache: false });
  if (asset?.statusCode !== 200 || !asset.stream || sha256(Buffer.from(await new Response(asset.stream).arrayBuffer())) !== expectedHash) {
    throw new Error("Private Blob checksum verification failed.");
  }

  let row;
  if (!existing) {
    await query("products?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
      body: JSON.stringify([{ ...definition, status: "published", delivery_ready: true }])
    });
    row = (await query(select))[0];
  } else if (existing.status === "draft") {
    await query(`products?id=eq.${definition.id}&status=eq.draft`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status: "published", delivery_ready: true })
    });
    row = (await query(select))[0];
  } else row = existing;

  if (!same(row) || row.status !== "published" || row.delivery_ready !== true) {
    throw new Error("Published catalogue state failed verification.");
  }
  process.stdout.write(`Published ${definition.id}; private ZIP checksum verified (${expectedHash}).\n`);
}

main().catch(error => {
  process.stderr.write(`Release stopped safely: ${error.message}\n`);
  process.exitCode = 1;
});
