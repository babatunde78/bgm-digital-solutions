'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require('@electric-sql/pglite');
let db;
const migration = fs.readFileSync('supabase/migrations/202612100001_seo_content_workspace.sql', 'utf8');
const item = {
  title: 'Draft', contentType: 'product_tutorial', productId: 'sample', targetAudience: 'Owners', primaryKeyword: 'guide',
  secondaryKeywords: ['guide details'], searchIntent: 'informational', draftContent: 'A sourced draft with useful content.',
  sourceReferences: ['https://www.bgmsolutions.site/'], factVerificationStatus: 'verified',
  seoTitle: 'Draft title', metaDescription: 'Draft description', approvalStatus: 'draft', publicationDate: ''
};
before(async () => {
  db = new PGlite();
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  await db.exec(migration);
});
after(async () => { await db?.close(); });

test('SEO content tables are private and service-role only', async () => {
  const tables = await db.query("select relname,relrowsecurity from pg_class where relname like 'seo_content_%' and relkind='r' order by relname");
  assert.equal(tables.rows.length, 3);
  assert.ok(tables.rows.every(row => row.relrowsecurity));
  const grants = await db.query("select has_table_privilege('anon','public.seo_content_items','select') as anon_read,has_table_privilege('authenticated','public.seo_content_items','select') as user_read,has_table_privilege('service_role','public.seo_content_items','select') as service_read");
  assert.deepEqual(grants.rows[0], { anon_read: false, user_read: false, service_read: true });
});

test('save RPC appends immutable revisions and rejects stale edits', async () => {
  const id = '22222222-2222-4222-8222-222222222222';
  const created = await db.query('select public.seo_content_save($1,$2::jsonb,null) as item', [id, JSON.stringify(item)]);
  assert.equal(created.rows[0].item.revision, 1);
  const updated = await db.query('select public.seo_content_save($1,$2::jsonb,1) as item', [id, JSON.stringify({ ...item, title: 'Edited draft' })]);
  assert.equal(updated.rows[0].item.revision, 2);
  await assert.rejects(db.query('select public.seo_content_save($1,$2::jsonb,1)', [id, JSON.stringify(item)]), /Revision conflict/);
  const history = await db.query('select revision,snapshot->>\'title\' as title from public.seo_content_revisions where item_id=$1 order by revision', [id]);
  assert.deepEqual(history.rows, [{ revision: 1, title: 'Draft' }, { revision: 2, title: 'Edited draft' }]);
});
