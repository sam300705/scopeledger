// Run against the local portable server with a fictional owner workspace only.
const {chromium}=require('playwright');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {pdf,docx}=require('./contract-fixtures.cjs');

test('owner reviews source evidence, publishes and verifies an amendment',async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({baseURL:'http://localhost:5173'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const [response]=await Promise.all([
    page.waitForResponse(r=>new URL(r.url()).pathname==='/api/workspace'),
    page.goto('/signin-with-chatgpt'),
  ]);
  let data=await response.json();
  if(!data.workspace){
    const [created]=await Promise.all([
      page.waitForResponse(r=>new URL(r.url()).pathname==='/api/workspace'&&r.request().method()==='GET'&&r.ok()),
      page.getByRole('button',{name:'Explore sample data'}).click(),
    ]);
    data=await created.json();
  }
  assert.equal(data.workspace?.demo,1);
  assert.equal(data.workspace.role,'owner');
  const button=name=>page.getByRole('button',{name,exact:true});
  const name='Evidence fixture '+crypto.randomUUID().slice(0,8);
  const project=await page.request.post('/api/projects?workspace='+data.workspace.id,{
    headers:{Origin:'http://localhost:5173'},
    data:{name,client:'Synthetic',client_email:'test@example.test',scope:'Two original pages.',budget:20000,rate:1000,due_date:'2027-02-01'},
  });
  assert.equal(project.status(),201);
  const id=(await project.json()).id;
  const query='?workspace='+data.workspace.id+'&project='+id;
  for(const [filename,bytes] of [['check.docx',Buffer.from(docx())],['check.pdf',pdf()]]){
    const result=await page.request.post('/api/documents'+query+'&kind=Agreement',{
      data:bytes,headers:{Origin:'http://localhost:5173','Content-Type':'application/octet-stream','X-Document-Name':filename},
    });
    assert.equal((await result.json()).status,'ready');
  }
  await Promise.all([page.waitForResponse(r=>new URL(r.url()).pathname==="/api/workspace"&&r.ok()),page.reload()]);
  await page.getByRole("heading",{name:"Your scope, under control."}).waitFor();
  await button("Evidence vault").press("Enter");
  await page.locator('.vault > label select').selectOption(id);
  async function upload(filename,text){
    await page.locator('.vault input[type=file]').setInputFiles({name:filename,mimeType:'text/plain',buffer:Buffer.from(text)});
    await button('Upload & extract').click();
    await page.getByRole('heading',{name:filename,exact:true}).waitFor();
    await page.getByLabel('Clause 1 category').selectOption('Quantity limit');
  }
  async function publish(version){
    await page.getByLabel('Review and precedence notes').fill('Confirmed against the fictional signed agreement.');
    await button('Save reviewed draft').click();
    await page.getByRole('heading',{name:'Version '+version+' · Draft'}).waitFor();
    assert.equal(await button('Publish baseline').isDisabled(),true);
    await page.getByLabel(/I verified the original/).check();
    await button('Publish baseline').click();
    await page.getByRole('heading',{name:'Version '+version+' · Published'}).waitFor();
  }
  await upload('terms.txt','Up to two pages.\nExcludes hosting.');
  await page.getByLabel('Clause 2 category').selectOption('Exclusion');
  await publish(1);
  const requestTitle='Scope check '+id.slice(0,8);
  const request=await page.request.post('/api/changes?workspace='+data.workspace.id,{
    headers:{Origin:'http://localhost:5173'},
    data:{project_id:id,title:requestTitle,description:'Add a third page.',source:'Fictional request',
      minutes:45,delay_days:1,due_date:'2027-01-15'},
  });
  assert.equal(request.status(),201);
  await page.getByLabel('Document type').selectOption('Amendment');
  await upload('change.txt','Up to three pages.');
  await page.getByLabel('Relationship').selectOption({index:1});
  await publish(2);
  const retrieval=page.getByRole('region',{name:'Clause retrieval'});
  const search=retrieval.getByRole('searchbox');
  await search.fill('hosting');
  await button('Search clauses').click();
  await retrieval.getByText(/Semantic rank/).first().waitFor({timeout:60000});
  assert.equal(await retrieval.locator('blockquote').first().innerText(),'Excludes hosting.');
  await retrieval.getByLabel('Search method').selectOption('semantic');
  await search.fill('three pages');
  await button('Search clauses').press('Enter');
  await retrieval.getByText('Up to three pages.',{exact:true}).waitFor();
  await page.getByText('Modified',{exact:true}).waitFor();
  await page.getByText(/Quantity · 2 → 3/).waitFor();
  assert.deepEqual(await page.locator(".vault-clause mark").allTextContents(),["two","three"]);
  await page.getByText('Retained',{exact:true}).waitFor();
  await button('Version 1 · Historical').press('Enter');
  await page.getByRole('heading',{name:'Version 1 · Published'}).waitFor();
  await page.getByRole('button',{name:/^Change requests/}).click();
  await page.getByLabel('Search requests').fill(requestTitle);
  await button(requestTitle).click();
  await button('Analyze scope').click();
  const panel=page.getByRole('dialog',{name:/Scope review/});
  const rounds=panel.getByText('Revision round preview',{exact:true});
  await rounds.click();
  await button('Preview rounds').click();
  await panel.getByText(/^Unknown ·/).waitFor();
  await panel.getByLabel('Evidence set').selectOption('example');
  await button('Preview rounds').click();
  await panel.getByText('Fictional · 0 covered · 4 excess').waitFor();
  await panel.getByLabel('Known through (UTC)').fill('2026-03-10');
  await button('Preview rounds').click();
  await panel.getByText('Fictional · 2 covered · 2 excess').waitFor();
  await panel.getByText(/Evidence against extra work/).click();
  await panel.getByText(/Two more rounds effective March 1/).waitFor();
  await rounds.click();
  await panel.getByLabel(/Request items/).fill('Add a third page.\nInclude hosting.');
  await button('Analyze items').click();
  await panel.getByText('Requested 3 versus a reviewed limit of 2 (page).').waitFor({timeout:60000});
  await panel.getByLabel('Inspect item').selectOption('1');
  await panel.getByText('Pinned baseline · Version 1').waitFor();
  await panel.getByText('Precedence and amendments').click();
  await panel.getByText(/Later published versions · 1/).waitFor();
  await page.setViewportSize({width:320,height:800});
  await panel.getByRole('button',{name:'Evidence',exact:true}).press('Enter');
  assert.equal(await panel.getByRole('region',{name:'Contract evidence'}).evaluate(el=>el===document.activeElement),true);
  await panel.getByLabel('Search pinned clauses').fill('hosting');
  const passage=panel.locator('article').filter({hasText:'Excludes hosting.'});
  await passage.locator('mark').filter({hasText:'hosting'}).waitFor();
  await passage.getByRole('button',{name:'Show source context'}).click();
  await passage.getByText(/Up to two pages/).waitFor();
  assert.match(await passage.getByRole('link').getAttribute('href'),/download=1/);
  assert.equal(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await panel.getByRole('button',{name:'Clear search'}).click();
  await panel.getByRole('button',{name:'Review',exact:true}).click();
  await page.setViewportSize({width:1280,height:900});
  await panel.getByLabel(/Decision 2/).selectOption('ambiguous');
  await panel.getByLabel('Review notes').fill('Clarify the requested hosting service.');
  await button('Save human review').click();
  await panel.getByText('Ambiguous · correct').waitFor();
  await panel.getByRole('button',{name:'Commercial estimate'}).click();
  await page.getByRole('dialog',{name:/Estimate ·/}).waitFor();
  await page.keyboard.press('Escape');
  await panel.getByText('Ambiguous · correct').waitFor();
  await page.keyboard.press('Escape');
  await panel.waitFor({state:'hidden'});
  await button('Commercial estimate').click();
  const estimate=page.getByRole('dialog',{name:/Estimate ·/});
  await estimate.getByLabel('Internal hourly cost').fill('5.00');
  await button('Add line').click();
  await estimate.getByLabel('Deliverable').last().fill('Publish pages');
  await estimate.getByLabel('Fixed fee').fill('40.00');
  await estimate.getByLabel('Tax (%)').fill('10');
  await button('Save estimate version').click();
  await estimate.getByText('Saved estimate version 1').waitFor();
  await estimate.getByText(/Linked to human review/).waitFor();
  await estimate.getByLabel('Scenario').selectOption('Goodwill');
  await button('Save estimate version').click();
  await estimate.getByText('Saved estimate version 2').waitFor();
  const history=estimate.getByLabel('Estimate history');
  await history.selectOption({index:1});
  await estimate.locator('dd').filter({hasText:/52[.]25/}).first().waitFor();
  assert.equal(await estimate.getByLabel('Scenario').inputValue(),'Standard');
  await page.keyboard.press('Escape');
  await estimate.waitFor({state:'hidden'});
  await button('Proposal drafts').click();
  const drafts=page.getByRole('dialog',{name:'Proposal drafts'});
  await drafts.getByLabel('Reviewed estimate').selectOption({index:2});
  await drafts.getByLabel('Agency contact').fill('agency@example.test');
  await drafts.getByLabel('Proposed expiry').fill('2099-01-01');
  for(const label of ['Contract references','Exclusions','Assumptions','Schedule impact','Payment terms','Approval instructions']){
    await drafts.getByLabel(label).fill(label==='Assumptions'?'X'.repeat(1500):'Example '+label);
  }
  await button('Save proposal version').click();
  await drafts.getByText('Saved draft · Version 1').waitFor();
  const [file]=await Promise.all([page.waitForEvent('download'),button('Download draft PDF').click()]);
  const {extractText}=await import('unpdf');
  const fs=require('node:fs');
  const pdfData=await extractText(new Uint8Array(fs.readFileSync(await file.path())),{mergePages:true});
  assert.ok(pdfData.totalPages>=2);
  assert.match(pdfData.text,/52\.25/);
  assert.match(pdfData.text,/Example Approval instructions/);
  assert.doesNotMatch(pdfData.text,/Clarify the requested|costRate|margin|Internal labor/);
  assert.ok((pdfData.text.match(/X/g)||[]).length>=1500);
  await drafts.getByLabel('Reviewed estimate').selectOption({index:1});
  await drafts.getByLabel('Payment terms').fill('Payment on delivery');
  await button('Save proposal version').click();
  await drafts.getByText('Saved draft · Version 2').waitFor();
  await drafts.getByLabel('Compare with').selectOption({index:1});
  await drafts.getByText('Before · Example Payment terms').waitFor();
  await drafts.getByText('After · Payment on delivery').waitFor();
  assert.equal(await drafts.getByText(/Issue saved version/).count(),0);
  await page.keyboard.press('Escape');
  await drafts.waitFor({state:'hidden'});
  await button('Record client approval').click();
  await page.locator('textarea[name=evidence]').fill('Fictional client authorized the original 7.50 fee on 1 January.');
  await button('Save decision').click();
  await button(requestTitle).click();
  const ledger=page.getByRole('dialog',{name:'Invoice ledger'});
  await button('Invoice ledger').click();
  await ledger.getByLabel('Invoice due date').fill('2020-01-01');
  await ledger.getByLabel('Reference or reason').fill('INV-1');
  await button('Record invoice').click();
  await ledger.getByText(/Overdue/).waitFor();
  await ledger.getByLabel('Amount (',{exact:false}).fill('2.50');
  await ledger.getByLabel('Reference or reason').fill('Receipt 1');
  await button('Record payment').click();
  await ledger.getByText('Receipt 1').waitFor();
  assert.match(await ledger.locator('dd').last().innerText(),/5[.]00/);
  await page.keyboard.press('Escape');
  await ledger.waitFor({state:'hidden'});
  await button('View linked baseline').click();
  await page.getByRole('heading',{name:'Version 1 · Published'}).waitFor();
  assert.equal(await retrieval.locator('blockquote').count(),0);
  await retrieval.getByLabel('Search method').selectOption('keyword');
  await search.fill('pages');
  await button('Search clauses').click();
  await retrieval.getByText('Up to two pages.',{exact:true}).waitFor();
  await page.context().route('**/retrieval-v1/model.onnx',route=>route.abort());
  await retrieval.getByLabel('Search method').selectOption('hybrid');
  await button('Search clauses').click();
  await retrieval.getByText(/Showing keywords only/).waitFor();
  await retrieval.getByText('Up to two pages.',{exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});
  await page.getByText('Excludes hosting.',{exact:true}).first().waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  await page.reload();
  await button('Commercial report').click();
  const report=page.getByRole('dialog',{name:'Commercial report'});
  await report.getByText(/Fictional sample workspace/).waitFor();
  await report.getByLabel('Report client').selectOption({label:'Synthetic'});
  await report.getByLabel('Report project').selectOption(id);
  await report.getByText('Current pipeline · 1 active project',{exact:true}).waitFor();
  await report.getByText('Monthly requests and human corrections').click();
  await report.getByText(/corrections in/).first().waitFor();
  assert.match(await report.locator('dd').nth(3).innerText(),/5[.]00/);
  await report.getByLabel('Ledger through').fill('2018-01-01');
  await button('Apply').click();
  await report.getByRole('heading',{name:/Ledger through 2018/}).waitFor();
  assert.match(await report.locator('dd').nth(3).innerText(),/0[.]00/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  await page.keyboard.press('Escape');
  await report.waitFor({state:'hidden'});
  await button('Notifications').click();
  const notices=page.getByRole('dialog',{name:'Notification center'});
  await notices.getByText(/Email delivery is unavailable/).waitFor();
  const latest=notices.getByRole('listitem').first();
  await latest.getByRole('button',{name:'Mark read'}).click();
  await latest.getByRole('button',{name:'Mark unread'}).waitFor();
  await latest.getByText('Email preview').click();
  await latest.getByText(/ScopeLedger · /).waitFor();
  await latest.getByRole('button',{name:'Mark unread'}).click();
  await latest.getByRole('button',{name:'Mark read'}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.deepEqual(errors,[]);
});
