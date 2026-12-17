// Local UI fixture. Independent-session and authorization checks run in integration.cjs.
const {chromium}=require('playwright');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');

test('mobile recipient compares versions and downloads the confirmed decision',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({baseURL:'http://localhost:5173',viewport:{width:390,height:844}});
  page.setDefaultTimeout(12000);
  const id=crypto.randomUUID(),first=crypto.randomUUID();
  const details={contact:'agency@example.test',expires:'2099-03-01',references:'Schedule A',exclusions:'Hosting',
    assumptions:'Materials supplied',payment:'Net 30',schedule:'After approval',instructions:'Confirm below'};
  const current={id,version:2,agency:'Studio',monogram:'S',client:'Client',project:'Delivery portal',brand:'#155588',
    request:'Add a third page',currency:'USD',classification:'out_of_scope',details,
    lines:[{description:'Third page',minutes:90,pricing:'fixed',price:5000,gross:5000}],
    gross:5000,minutes:90,discount:0,absorbed:0,net:5000,tax:500,total:5500,delay:2};
  const data={issue:{proposal_id:id,status:'issued',issued_at:'2026-01-01',zone:'UTC',email:'client@example.test'},
    versions:[current,{...current,id:first,version:1,details:{...details,payment:'Net 15'}}],responses:[]};
  let signed=false;
  await page.route('**/api/portal?*',async route=>{
    if(!signed)return route.fulfill({status:401,json:{}});
    if(route.request().method()==='POST'){
      const body=route.request().postDataJSON();
      assert.deepEqual(body,{sequence:0,action:'approved',message:'Confirmed',confirmed:true});
      data.issue.status='approved';
      data.responses.push({...body,sequence:1,created_at:'2026-01-02'});
      return route.fulfill({status:201,json:{}});
    }
    await route.fulfill({json:data});
  });
  await page.goto('/portal?id='+id);
  assert.equal(await page.getByRole('link',{name:/Sign in/}).getAttribute('href'),'/api/auth/login?proposal='+id);
  signed=true;
  await page.route('**/api/portal',route=>route.fulfill({json:{issues:[{...current,status:'issued',expires:details.expires,zone:'UTC'}]}}));
  await page.goto('/portal');
  await page.getByRole('link',{name:/Awaiting decision/}).click();
  await page.getByLabel('Compare with').selectOption(first);
  await page.getByText(/Net 15 → Net 30/).waitFor();
  await page.getByRole('combobox',{name:'Response'}).selectOption('approved');
  await page.getByLabel('Message').fill('Confirmed');
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Approve proposal'}).click();
  await page.getByText('Confirmed',{exact:true}).waitFor();
  assert.equal(await page.getByRole('checkbox').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:/Download/}).click()]);
  const {extractText}=await import('unpdf');
  const {text}=await extractText(new Uint8Array(fs.readFileSync(await download.path())),{mergePages:true});
  assert.match(text,/APPROVED/);
  assert.ok(text.includes(id)&&text.includes('USD 55.00')&&text.includes('Confirmed'));
});
