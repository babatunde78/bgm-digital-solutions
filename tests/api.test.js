'use strict';
const {test,beforeEach,afterEach}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {hash}=require('../lib/http');
const {confirm,publicOrder}=require('../lib/orders');
const {verify}=require('../lib/tokens');
const originalFetch=global.fetch;
const token=crypto.randomBytes(32).toString('base64url');
function response(){return {statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(data){this.data=data;return this},end(){},destroy(){this.destroyed=true}}}
function reply(value){return {ok:true,status:200,text:async()=>JSON.stringify(value),json:async()=>value}}
beforeEach(()=>{
  Object.assign(process.env,{SITE_URL:'https://store.example',PAYSTACK_MODE:'test',PAYSTACK_SECRET_KEY:'sk_test_synthetic',PAYSTACK_WEBHOOK_MODE:'legacy',SUPABASE_URL:'https://db.example',SUPABASE_SERVICE_ROLE_KEY:'synthetic',DELIVERY_SECRET:'synthetic-secret-at-least-32-characters'});
  global.fetch=async()=>{throw Error('Unexpected network call')};
});
afterEach(()=>{global.fetch=originalFetch});
test('session requires same-origin POST and uses secure HttpOnly cookie',async()=>{
  const handler=require('../api/session'),res=response();
  await handler({method:'POST',headers:{origin:'https://store.example'}},res);
  assert.equal(res.statusCode,200);assert.match(res.headers['Set-Cookie'],/HttpOnly/);assert.match(res.headers['Set-Cookie'],/; Secure/);
  const rejected=response();await handler({method:'POST',headers:{origin:'https://evil.example'}},rejected);assert.equal(rejected.statusCode,403);
});

test('store analytics accepts only anonymous international and enquiry signals', async () => {
  Object.assign(process.env, { POSTHOG_PROJECT_TOKEN: 'phc_synthetic', POSTHOG_REGION: 'eu' });
  const calls = [];
  global.fetch = async (url, options) => { calls.push({ url, body: JSON.parse(options.body) }); return reply({}); };
  const handler = require('../api/store-status');
  for (const input of [
    { event: 'international_page_viewed', pageId: 'international' },
    { event: 'service_enquiry_brief_prepared', serviceId: 'accounting-workflows' },
    { event: 'service_enquiry_contact_opened', serviceId: 'accounting-workflows', contactMethod: 'whatsapp' }
  ]) {
    const res = response();
    await handler({ method: 'POST', headers: { origin: 'https://store.example', 'content-type': 'application/json' }, body: input }, res);
    assert.equal(res.statusCode, 204);
  }
  assert.deepEqual(calls.map(call => call.body.event), [
    'international_page_viewed', 'service_enquiry_brief_prepared', 'service_enquiry_contact_opened'
  ]);
  assert.deepEqual(calls[0].body.properties, { page_id: 'international', $process_person_profile: false });
  assert.deepEqual(calls[1].body.properties, { service_id: 'accounting-workflows', $process_person_profile: false });
  assert.deepEqual(calls[2].body.properties, { service_id: 'accounting-workflows', contact_method: 'whatsapp', $process_person_profile: false });
  assert.equal(Object.hasOwn(calls[2].body.properties, 'email'), false);
  const invalid = response();
  await handler({ method: 'POST', headers: { origin: 'https://store.example', 'content-type': 'application/json' }, body: { event: 'service_enquiry_brief_prepared', serviceId: 'unknown-service', email: 'buyer@example.test' } }, invalid);
  assert.equal(invalid.statusCode, 400);
  assert.equal(calls.length, 3);
});

test('production session accepts the canonical custom domain and rejects the former deployment origin', async () => {
  process.env.SITE_URL = 'https://www.bgmsolutions.site';
  const handler = require('../api/session');
  const accepted = response();
  await handler({ method: 'POST', headers: { origin: 'https://www.bgmsolutions.site' } }, accepted);
  assert.equal(accepted.statusCode, 200);
  assert.deepEqual(accepted.data, { ready: true });
  const rejected = response();
  await handler({ method: 'POST', headers: { origin: 'https://bgm-digital-solutions.vercel.app' } }, rejected);
  assert.equal(rejected.statusCode, 403);
});
test('verification requires possession of the purchase session, not just a reference',async()=>{
  const handler=require('../api/verify-payment');
  let res=response();await handler({method:'GET',headers:{},query:{reference:'bgm-reference'}},res);assert.equal(res.statusCode,401);
  global.fetch=async url=>String(url).includes('/rpc/store_rate_limit')?reply(true):reply([{id:crypto.randomUUID(),reference:'bgm-reference',environment:'test',session_hash:hash('another'),created_at:new Date().toISOString()}]);
  // No matching recovered session.
  const prior=global.fetch;global.fetch=async(url,...rest)=>String(url).includes('store_order_sessions')?reply([]):prior(url,...rest);
  res=response();await handler({method:'GET',headers:{cookie:`bgm_session=${token}`},query:{reference:'bgm-reference'}},res);assert.equal(res.statusCode,401);
  assert.equal(res.data.error, 'Reopen your purchase in the original browser or contact BGM support to recover access.');
});
test('webhook rejects short signatures without crashing and acknowledges only after persistence',async()=>{
  const handler=require('../api/paystack-webhook');
  const raw=Buffer.from(JSON.stringify({event:'charge.success',data:{id:1,reference:'bgm-reference',domain:'test'}}));
  let res=response();await handler({method:'POST',body:raw,headers:{'x-paystack-signature':'abc'}},res);assert.equal(res.statusCode,401);
  const signature=crypto.createHmac('sha512',process.env.PAYSTACK_SECRET_KEY).update(raw).digest('hex');
  const calls=[];global.fetch=async(url,options)=>{calls.push([url,options]);return reply(null)};
  res=response();await handler({method:'POST',body:raw,headers:{'x-paystack-signature':signature}},res);
  assert.equal(res.statusCode,200);assert.equal(calls.length,1);assert.match(calls[0][0],/store_events/);assert.equal(calls[0][1].headers.Prefer,'resolution=ignore-duplicates');
  global.fetch=async()=>({ok:false});res=response();await handler({method:'POST',body:raw,headers:{'x-paystack-signature':signature}},res);assert.equal(res.statusCode,503);
});
test('paid downloads are issued from the snapshot without another Paystack request or buyer email',async()=>{
  const order={id:crypto.randomUUID(),status:'paid',reference:'bgm-reference',environment:'test',product_id:'guide',product_name:'Guide v1',assets:['private/v1.zip','private/bonus.zip']};
  assert.equal(await confirm(order),order);
  const output=await publicOrder(order);assert.equal(output.downloads.length,2);assert.equal(output.product.name,'Guide v1');assert.equal(output.customerEmail,undefined);
});
test('paid Campus Excel buyers receive a short-lived desktop link only while its release is published',async()=>{
  process.env.PAYSTACK_CURRENCIES='NGN';
  const desktop={id:'campus-bursary-documents',name:'Campus Bursary Documents',status:'draft',amounts:{NGN:20000000},delivery_ready:false,blob_pathnames:['campus-bursary-documents/v0.1.1/campus-bursary-documents-setup-0.1.1.exe']};
  global.fetch=async()=>reply([desktop]);
  const orders=['campus-bursary-package-a','campus-bursary-package-b','campus-bursary-full-excel'].map(product_id=>({id:crypto.randomUUID(),status:'paid',reference:'campus-reference',environment:'test',product_id,product_name:product_id,assets:['campus-bursary/v0.2.1/buyer.zip']}));
  for (const order of orders) assert.equal((await publicOrder(order)).downloads.length,1);
  desktop.status='published';desktop.delivery_ready=true;
  const output=await publicOrder(orders[0]);
  assert.equal(output.downloads.length,2);
  assert.equal(output.downloads[1].name,'campus-bursary-documents-setup-0.1.1.exe');
  const url=new URL(output.downloads[1].url,'https://store.example');
  const token=verify(url.searchParams.get('token'),'campus-desktop-upgrade');
  assert.equal(token.order,orders[0].id);
  assert.equal(token.exp-token.iat,600);
  for (const order of orders) assert.equal((await publicOrder(order)).downloads.length,2);
});
test('worker endpoint requires a constant-time checked bearer secret',async()=>{
  process.env.CRON_SECRET='synthetic-worker-secret';
  const res=response();await require('../api/process-payments')({method:'GET',headers:{authorization:'Bearer wrong'}},res);assert.equal(res.statusCode,401);
});
test('deployment readiness checks are protected by the worker credential',async()=>{
  process.env.CRON_SECRET='synthetic-worker-secret';
  const res=response();await require('../api/process-payments')({method:'GET',headers:{},query:{check:'readiness'}},res);assert.equal(res.statusCode,401);
});
test('private desktop release verification is preview-only and hashes the complete private object', async t => {
  const previousEnvironment = process.env.VERCEL_ENV;
  const db = require('../lib/db');
  const storage = require('../lib/storage');
  const contents = Buffer.from('synthetic installer bytes');
  const sha256 = crypto.createHash('sha256').update(contents).digest('hex');
  const path = 'campus-bursary-documents/v0.1.1/campus-bursary-documents-setup-0.1.1.exe';
  t.mock.method(db, 'query', async () => [{
    id: 'campus-bursary-documents', status: 'draft', amounts: { NGN: 20000000 },
    delivery_ready: false, blob_pathnames: [path]
  }]);
  t.mock.method(storage, 'head', async () => ({ url: `https://store.private.blob.vercel-storage.com/${path}`, size: contents.length }));
  t.mock.method(storage, 'get', async () => ({
    statusCode: 200,
    blob: { size: contents.length },
    stream: new ReadableStream({ start(controller) { controller.enqueue(contents); controller.close(); } })
  }));
  const handler = require('../api/desktop-release-verify');
  try {
    process.env.VERCEL_ENV = 'production';
    const production = response();
    await handler({ method: 'GET', headers: {}, query: {} }, production);
    assert.equal(production.statusCode, 404);
    process.env.VERCEL_ENV = 'preview';
    const preview = response();
    await handler({ method: 'GET', headers: {}, query: {} }, preview);
    assert.equal(preview.statusCode, 200);
    assert.equal(preview.data.sha256, sha256);
    assert.equal(preview.data.bytes, contents.length);
    assert.equal(preview.data.private, true);
    assert.equal(JSON.stringify(preview.data).includes(path), false);
  } finally {
    if (previousEnvironment === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = previousEnvironment;
  }
});
test('invalid download tokens never fetch storage or payment data',async()=>{
  const res=response();await require('../api/download')({method:'GET',headers:{},query:{token:'invalid'}},res);assert.equal(res.statusCode,401);
});
test('a download token cannot be reassigned to another purchaser order',async()=>{
  const {sign}=require('../lib/tokens');
  const now=Math.floor(Date.now()/1000);
  const token=sign({v:1,purpose:'download',order:crypto.randomUUID(),file:0,iat:now,exp:now+600});
  const [encoded,signature]=token.split('.');
  const claims=JSON.parse(Buffer.from(encoded,'base64url').toString());
  claims.order=crypto.randomUUID();
  const reassigned=`${Buffer.from(JSON.stringify(claims)).toString('base64url')}.${signature}`;
  const res=response();
  await require('../api/download')({method:'GET',headers:{},query:{token:reassigned}},res);
  assert.equal(res.statusCode,401);
  assert.match(res.data.error,/expired or is invalid/i);
});
test('paused email disables recovery without touching the email provider',async()=>{
  process.env.EMAIL_ENABLED='false';
  const res=response();await require('../api/recover-purchase')({method:'POST',headers:{origin:'https://store.example','content-type':'application/json'},body:{email:'buyer@example.com',reference:'bgm-reference'}},res);
  assert.equal(res.statusCode,503);assert.equal(res.data.code,'email_paused');
});
test('published catalogue selects status and enables checkout without exposing private asset paths',async()=>{
  Object.assign(process.env,{CHECKOUT_ENABLED:'true',BLOB_STORE_ID:'store_synthetic',CRON_SECRET:'synthetic',PAYSTACK_CURRENCIES:'NGN'});
  const product={id:'guide',name:'Guide',category:'Resources',short:'Guide',description:'Guide',features:[],amounts:{NGN:750000},status:'published',delivery_ready:true,blob_pathnames:['private/v1.zip']};
  global.fetch=async address=>{
    const selected=new URL(address).searchParams.get('select').split(',');
    return reply([Object.fromEntries(selected.map(field=>[field,product[field]]))]);
  };
  const res=response();await require('../api/catalog')({method:'GET',headers:{}},res);
  assert.equal(res.statusCode,200);
  assert.equal(res.data.products[0].paymentEnabled,true);
  assert.equal(res.data.products[0].assets,undefined);
  assert.equal(res.data.products[0].blob_pathnames,undefined);
});
module.exports={response,reply};
