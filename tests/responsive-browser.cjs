// Local fictional workspace only. Set SCREENSHOT_DIR to an existing private directory to capture screens.
const {chromium}=require('playwright');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {join}=require('node:path');

test('agency screens fit eight widths and mobile navigation closes on selection',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({baseURL:'http://localhost:5173',viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const [res]=await Promise.all([page.waitForResponse(r=>r.url().includes('/api/workspace?')),page.goto('/signin-with-chatgpt')]);
  assert.equal((await res.json()).workspace.demo,1);
  await page.getByRole('heading',{name:'Your scope, under control.'}).waitFor();
  const problems=[];
  const views=['Overview','Change requests','Projects & scope','Clients','Evidence vault','Activity log','Team access','How it works'];
  for(const [index,name] of views.entries()){
    await page.setViewportSize({width:1440,height:900});
    await page.locator('.nav-item').filter({hasText:name}).first().click();
    await page.getByRole('heading',{name:index?name:'Your scope, under control.',level:1}).waitFor();
    await page.waitForTimeout(500);
    for(const width of [1920,1440,1366,1024,768,390,375,320]){
      await page.setViewportSize({width,height:900});
      await page.waitForTimeout(150);
      const size=await page.evaluate(()=>({
        page:document.documentElement.scrollWidth,
        clipped:[...document.querySelectorAll('.stat strong,.change-table,.member-table,.request-tabs')].filter(el=>el.scrollWidth>el.clientWidth+1&&el.clientWidth).map(el=>el.className)
      }));
      if(size.page>width||size.clipped.length)problems.push({name,width,...size});
      if(process.env.SCREENSHOT_DIR)await page.screenshot({path:join(process.env.SCREENSHOT_DIR,'agency-'+index+'-'+width+'.png')});
    }
  }
  await page.locator('[data-slot=sidebar-trigger]').click();
  await page.getByRole('dialog').locator('.nav-item').filter({hasText:'Overview'}).click();
  await page.getByRole('dialog').waitFor({state:'hidden'});
  await page.getByRole('heading',{name:'Your scope, under control.'}).waitFor();
  assert.deepEqual(problems,[]);
});
