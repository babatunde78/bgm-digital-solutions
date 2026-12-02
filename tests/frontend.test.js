'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
test('format filters combine with task, category and search while preserving catalogue order',()=>{
  const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://store.example/?task=rent',runScripts:'outside-only'});
  const {window}=dom;
  window.PRODUCTS=[
    ['rent-workbook-new','Rent workbook','Track rent in Excel','Business Software'],
    ['rent-app','Rent Windows app','Track rent and export PDF statements','Business Software'],
    ['rent-workbook-old','Rent workbook classic','Track rent in an Excel workbook','Business Software'],
    ['stock-workbook','Stock workbook','Track inventory in Excel','Business Software'],
    ['rent-guide','Rent PDF guide','A PDF guide for landlords','Business Resources']
  ].map(([id,name,short,category])=>({id,name,short,category,features:[],price:'NGN 10,000',status:'live'}));
  window.eval(fs.readFileSync('app.js','utf8'));
  const {document}=window;
  const results=()=>[...document.querySelectorAll('#product-grid h3')].map(item=>item.textContent);
  const filter=document.querySelector('#format');
  const change=(element,value,event='change')=>{
    element.value=value;
    element.dispatchEvent(new window.Event(event));
  };
  change(filter,'excel');
  assert.deepEqual(results(),['Rent workbook','Rent workbook classic']);
  change(document.querySelector('#search'),'classic','input');
  assert.deepEqual(results(),['Rent workbook classic']);
  change(document.querySelector('#category'),'Business Resources');
  assert.deepEqual(results(),[]);
  document.querySelector('[data-task="stock"]').click();
  assert.deepEqual(results(),['Stock workbook']);
  assert.equal(filter.value,'excel');
  document.querySelector('[data-task="rent"]').click();
  change(filter,'windows');
  assert.deepEqual(results(),['Rent Windows app']);
  change(filter,'guides');
  assert.deepEqual(results(),['Rent PDF guide']);
  document.querySelector('#clear-filters').click();
  assert.equal(filter.value,'all');
  assert.equal(results().length,5);
  dom.window.close();
});
test('related products show up to three published products sharing a task in catalogue order',()=>{
  const current='rental-income-arrears-ledger';
  const dom=new JSDOM(fs.readFileSync('product.html','utf8'),{url:'https://store.example/product.html?id='+current,runScripts:'outside-only'});
  const {window}=dom;
  window.PRODUCTS=[
    ['new-rent-tool','Track rent and tenants','live'],
    ['unrelated','Track inventory','live'],
    ['rent-service','Rent advice','service'],
    [current,'Monitor arrears','live'],
    ['rental-payout-dashboard','Reconcile payouts','live'],
    ['owner-statements','Prepare rental income reports','live'],
    ['rent-clear','Track rent','live']
  ].map(([id,short,status])=>({id,name:id,short,status,category:'Business Software',description:short,features:[],price:'NGN 10,000'}));
  window.eval(fs.readFileSync('app.js','utf8'));
  const links=[...window.document.querySelectorAll('#related-products a')];
  assert.deepEqual(links.map(link=>new URL(link.href).searchParams.get('id')),['new-rent-tool','rental-payout-dashboard','owner-statements']);
  dom.window.close();
});
test('a new product displays its public PDF sample only when the file exists',async()=>{
  for (const available of [true,false]) {
    const id='new-pdf-guide';
    const dom=new JSDOM(fs.readFileSync('product.html','utf8'),{url:'https://store.example/product.html?id='+id,runScripts:'outside-only'});
    const {window}=dom;
    window.PRODUCTS=[{id,name:'New guide',category:'Career Guides',short:'Example',description:'Example',features:[],price:'NGN 10,000',status:'live'}];
    const requests=[];
    window.fetch=async (url, options)=>{
      requests.push([url,options.method]);
      return {ok:available,headers:new Headers({'Content-Type':available?'application/pdf':'text/html'})};
    };
    window.eval(fs.readFileSync('app.js','utf8'));
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(requests,[['assets/product-samples/new-pdf-guide.pdf','HEAD']]);
    const sample=window.document.querySelector('#product-samples a[download]');
    assert.equal(sample?.getAttribute('href'),available?'assets/product-samples/new-pdf-guide.pdf':undefined);
    dom.window.close();
  }
});
test('product pages offer only the public samples for the selected product',()=>{
  for (const [id, files] of [
    ['campus-bursary-documents',['assets/campus-documents-samples/receipt.pdf','assets/campus-documents-samples/statement.pdf','assets/campus-documents-samples/voucher.pdf']],
    ['rent-collection-owner-payout-manager',['rent-owner-statement-sample.html']],
    ['nigeria-small-employer-payroll',[]]
  ]) {
    const dom=new JSDOM(fs.readFileSync('product.html','utf8'),{url:'https://store.example/product.html?id='+id,runScripts:'outside-only'});
    const {window}=dom;
    window.PRODUCTS=[{id,name:id,category:'Business Software',short:'Example',description:'Example',features:[],price:'NGN 10,000',status:'live'}];
    window.eval(fs.readFileSync('app.js','utf8'));
    const links=[...window.document.querySelectorAll('#product-samples a')];
    assert.deepEqual(links.map(link=>link.getAttribute('href')),files);
    for (const link of links.filter(link=>link.href.endsWith('.pdf'))) assert.ok(link.hasAttribute('download'));
    dom.window.close();
  }
});
test('comparison retains selections across filters and limits the table to three products',()=>{
  const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://store.example',runScripts:'outside-only'});
  const {window}=dom;
  window.PRODUCTS=['Payroll','Stock','Rent','Careers'].map(name=>({
    id:name.toLowerCase(),name,category:'Business Software',short:'For '+name,features:[name+' example'],price:'NGN 10,000',status:'live'
  }));
  window.eval(fs.readFileSync('app.js','utf8'));
  const {document}=window;
  const choices=()=>[...document.querySelectorAll('#product-grid input[type="checkbox"]')];
  choices()[0].click();
  choices()[1].click();
  choices()[2].click();
  assert.equal(choices()[3].disabled,true);
  assert.deepEqual([...document.querySelectorAll('#comparison-table thead a')].map(link=>link.textContent),['Payroll','Stock','Rent']);
  const search=document.querySelector('#search');
  search.value='Careers';
  search.dispatchEvent(new window.Event('input'));
  assert.equal(choices()[0].disabled,true);
  assert.match(document.querySelector('#comparison-table').textContent,/Stock example/);
  document.querySelector('#clear-comparison').click();
  assert.equal(choices()[0].disabled,false);
  assert.equal(document.querySelector('#comparison-table').closest('[hidden]')!==null,true);
  dom.window.close();
});
test('task shortcuts preserve catalogue order and clear with the existing filters',()=>{
  const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://store.example/?task=stock&utm_source=whatsapp#products',runScripts:'outside-only'});
  const {window}=dom;
  const ids=['new-workbook','interactive-inventory-stock','nigeria-small-employer-payroll','drinks-stock-customer-book','stock-market-guide'];
  window.PRODUCTS=ids.map(id=>({id,name:id,category:'Business Software',short:id==='new-workbook'?'Track inventory and payroll':'Example',price:'NGN 10,000'}));
  window.eval(fs.readFileSync('app.js','utf8'));
  const titles=()=>Array.from(window.document.querySelectorAll('#product-grid h3'),item=>item.textContent);
  const shortcut=window.document.querySelector('[data-task="stock"]');
  assert.deepEqual(titles(),[ids[0],ids[1],ids[3]]);
  assert.equal(shortcut.getAttribute('aria-pressed'),'true');
  window.document.querySelector('[data-task="payroll"]').click();
  assert.deepEqual(titles(),[ids[0],ids[2]]);
  assert.equal(window.location.search,'?task=payroll&utm_source=whatsapp');
  window.document.querySelector('[data-filter="all"]').click();
  assert.deepEqual(titles(),ids);
  assert.equal(window.location.search,'?utm_source=whatsapp');
  assert.equal(window.location.hash,'#products');
  assert.equal(shortcut.getAttribute('aria-pressed'),'false');
  dom.window.close();
});
test('purchase recovery links open the recovery section',()=>{
  const page=new JSDOM(fs.readFileSync('payment-success.html','utf8'));
  assert.equal(page.window.document.querySelector('#find-purchase h2').textContent,'Find my purchase');
  page.window.close();
  for(const file of ['index.html','support.html','product.html']){
    const dom=new JSDOM(fs.readFileSync(file,'utf8'));
    assert.ok(dom.window.document.querySelector('a[href="payment-success.html#find-purchase"]'));
    dom.window.close();
  }
});
test('payroll detail links to requirements and opens the fictional payslip preview',()=>{
  const id='nigeria-small-employer-payroll';
  const dom=new JSDOM(fs.readFileSync('product.html','utf8'),{url:'https://store.example/product.html?id='+id,runScripts:'outside-only'});
  const {window}=dom;
  window.PRODUCTS=[{id,name:'Payroll',category:'Business Software',short:'Payroll workbook',description:'Payroll workbook',features:['Payslips'],price:'NGN 10,000',amounts:{NGN:1000000},status:'live'}];
  window.eval(fs.readFileSync('app.js','utf8'));
  const {document}=window;
  assert.ok(document.querySelector('.detail-summary a[href="#requirements"]'));
  assert.match(document.querySelector('#requirements').textContent,/Excel 2016/);
  assert.match(document.querySelector('.detail-visual a').href,/nigeria-small-employer-payroll-mockup-v1\.1\.webp$/);
  assert.match(document.querySelector('.detail-visual img').alt,/Fictional payroll dashboard/);
  dom.window.close();
});
test('catalogue strings cannot inject HTML or inline JavaScript and currencies follow the product',()=>{
  const dom=new JSDOM(fs.readFileSync('index.html','utf8'),{url:'https://store.example',runScripts:'outside-only'});
  const {window}=dom;
  window.PRODUCTS=[{id:"bad');alert(1)//",name:'<img src=x onerror=alert(1)>',category:'<script>bad</script>',short:'Test',description:'Guide',features:['<b>safe</b>'],price:'NGN 7,500',amounts:{NGN:750000},paymentEnabled:true,status:'live'}];
  window.eval(fs.readFileSync('app.js','utf8'));
  assert.equal(window.document.querySelector('#product-grid img'),null);
  assert.equal(window.document.querySelector('#product-grid [onclick]'),null);
  assert.match(window.document.querySelector('.cover').textContent,/<img/);
  window.document.querySelector('.buy').click();
  assert.equal(window.document.querySelector('#checkout-modal').hidden,false);
  assert.equal(window.document.querySelectorAll('#checkout-currency option').length,1);
  assert.equal(window.document.querySelector('#checkout-currency').value,'NGN');
  window.document.querySelector('#checkout-close').click();assert.equal(window.document.querySelector('#checkout-modal').hidden,true);
  dom.window.close();
});
test('store and purchase support links use the supplied WhatsApp number',()=>{
  for(const file of ['index.html','payment-success.html']){
    const dom=new JSDOM(fs.readFileSync(file,'utf8'));
    const links=[...dom.window.document.querySelectorAll('a[href^="https://wa.me/"]')];
    assert(links.length>0);
    for(const link of links){assert.equal(new URL(link.href).pathname,'/2349031921294');assert.match(link.rel,/noopener/)}
    assert.equal(dom.window.document.querySelectorAll('script:not([src])').length,0);
    dom.window.close();
  }
});
