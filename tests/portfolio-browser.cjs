const {chromium}=require('playwright');
const {test}=require('node:test');
const assert=require('node:assert/strict');

test('owner portfolio drill-down reconciles recent activity and date cutoff on mobile',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({baseURL:'http://localhost:5173',viewport:{width:320,height:800}});
  await page.goto('/signin-with-chatgpt');
  const [res]=await Promise.all([page.waitForResponse(r=>r.url().includes('/api/portfolio?')),
    page.getByRole('button',{name:'Commercial report'}).click()]);
  const data=await res.json();
  assert.equal(data.demo,true);
  const report=page.getByRole('dialog',{name:'Commercial report'});
  await report.getByText(/Recent ledger activity through/).click();
  const activity=data.projects.flatMap(p=>p.activity).sort((a,b)=>b.at.localeCompare(a.at));
  if(activity.length)await report.getByText(activity[0].day+' · '+activity[0].kind+' · ').first().waitFor();
  else await report.getByText('No entries by this date.').waitFor();
  await report.getByText('Overdue invoices · '+data.projects.reduce((n,p)=>n+p.overdueInvoices.length,0),{exact:true}).click();
  await report.getByText(/Monthly requests and human corrections/).click();
  await report.getByText(/Unquoted estimates/).click();
  assert.equal(await report.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await report.getByLabel('Ledger through').fill('2018-01-01');
  await report.getByRole('button',{name:'Apply'}).click();
  await report.getByText('Recent ledger activity through 2018-01-01').click();
  await report.getByText('No entries by this date.').waitFor();
});
