// Local UI fixture only. No account mutations reach the server.
const {test}=require('node:test');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

test('independent profile shows private activity and requires typed closure confirmation',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({baseURL:'http://localhost:5173'});
  page.setDefaultTimeout(10000);
  const email='example@example.test',id=crypto.randomUUID();
  let confirmed=false;
  await page.route('**/api/workspace?*',async route=>{
    const result=await route.fetch();
    const json=await result.json();
    assert.equal(json.workspace.demo,1);
    json.user.mode='oidc';
    await route.fulfill({json});
  });
  await page.route('**/api/auth/account',route=>route.fulfill({json:{
    name:'Fictional owner',accountId:crypto.randomUUID(),email,pending:{id,requested_at:'2026-01-01'}
  }}));
  await page.route('**/api/auth/privacy*',route=>{
    if(route.request().method()==='DELETE'){
      assert.deepEqual(route.request().postDataJSON(),{requestId:id,email,confirm:'DELETE'});
      confirmed=true;
      return route.fulfill({json:{requestId:id,closedAt:'2026-01-01',verified:true}});
    }
    return route.fulfill({json:{profile:{email,created_at:'2025-12-01'},roles:[],sessions:[],responses:[],
      history:[{action:'Session started',created_at:'2026-01-01'}]}});
  });
  await page.goto('/signin-with-chatgpt');
  await page.getByText('Account settings',{exact:true}).click();
  await page.getByRole('button',{name:'Data and privacy'}).click();
  await page.getByText('Recent account events').click();
  await page.getByText(/Session started/).waitFor();
  await page.getByLabel('Verified email').fill(email);
  const close=page.getByRole('button',{name:'Permanently close account'});
  await close.click();
  assert.equal(confirmed,false);
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await close.click();
  await page.getByText(/Account closed and local sessions removed/).waitFor();
  assert.equal(confirmed,true);
});
