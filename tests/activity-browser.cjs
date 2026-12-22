// Optional local check. Requires Playwright, Chromium and a disposable local database.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { test } = require("node:test");

test("sample history supports keyboard navigation and a narrow viewport", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ baseURL: "http://localhost:5173" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === "/api/workspace"),
    page.goto("/signin-with-chatgpt"),
  ]);
  let snapshot = await response.json();
  if(!snapshot.workspace){
    const [demo]=await Promise.all([
      page.waitForResponse(r=>r.url().includes('/api/workspace?mode=dashboard')&&r.ok()),
      page.getByRole('button',{name:'Explore sample data'}).click()
    ]);
    snapshot=await demo.json();
  }
  assert.equal(snapshot.workspace?.demo, 1, "Select a fictional workspace first");
  assert.equal(snapshot.events.length, 4);
  const name='Hold fixture '+crypto.randomUUID().slice(0,8);
  await page.getByRole('button',{name:'Projects & scope'}).click();
  await page.getByRole('button',{name:'New project',exact:true}).first().click();
  const dialog=page.getByRole('dialog');
  for(const [key,value] of Object.entries({name,client:'Synthetic',client_email:'test@example.test',
    scope:'Two original pages.',budget:'200',rate:'10',due_date:'2027-02-01'})){
    await dialog.locator('[name="'+key+'"]').fill(value);
  }
  const [created]=await Promise.all([
    page.waitForResponse(r=>r.request().method()==='POST'&&r.url().includes('/api/projects?')),
    page.getByRole('button',{name:'Save baseline'}).click()
  ]);
  assert.equal(created.status(),201);
  const {id}=await created.json();
  await dialog.waitFor({state:'hidden'});
  await page.getByText(name,{exact:true}).first().waitFor();
  // Exercise UI boundaries against actual local D1 with smaller pages.
  await page.route("**/api/events?*", route => {
    const url = new URL(route.request().url());
    url.searchParams.set("limit", "2");
    return route.continue({ url: url.href });
  });
  await page.getByRole("button", { name: "Team access" }).press("Enter");
  await page.getByText(/No additional teammates|Team access · Page 1/).waitFor();
  await page.getByRole("button", { name: "Activity log" }).press("Enter");
  const rows = page.locator(".audit-row");
  await page.getByText("Page 1 · 2 events").waitFor();
  const first = await rows.allTextContents();
  assert.equal(first.length, 2);
  await page.getByRole("button", { name: "Older events" }).press("Enter");
  await page.getByText("Page 2 · 2 events").waitFor();
  assert.notDeepEqual(await rows.allTextContents(), first);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Newer events" }).press("Enter");
  await page.getByText("Page 1 · 2 events").waitFor();
  assert.deepEqual(await rows.allTextContents(), first);
  await page.getByLabel('Search evidence').fill(name);
  await page.getByRole('button',{name:'Apply filters'}).click();
  await rows.filter({hasText:name}).first().getByText('Project created',{exact:true}).waitFor({timeout:10000});
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByText('Filtered JSON').click()]);
  const records=JSON.parse(require('node:fs').readFileSync(await download.path(),'utf8'));
  assert.equal(records.length,1);
  assert.equal(records[0].action,'Project created');
  assert.equal(records[0].entity_id,id);
  assert.ok(records[0].detail.includes(name));
  await page.setViewportSize({width:1280,height:800});
  await page.reload();
  await page.getByRole("heading",{name:"Your scope, under control."}).waitFor();
  await page.getByRole('button',{name:'Activity log'}).press('Enter');
  await page.getByLabel('Project filter').selectOption(id);
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Apply filters'}).click();
  await page.getByLabel('Reason or case reference').fill('Synthetic test hold');
  await page.getByRole('button',{name:'Apply legal hold'}).click();
  await page.getByText(name+' · Document hold active').waitFor();
  await page.getByLabel('Reason or case reference').fill('Synthetic test complete');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Release hold'}).click();
  await page.getByText(name+' · Document hold inactive').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(errors, []);
});

test("request pages, client search and details use the same sample workspace", async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({baseURL:"http://localhost:5173"});
  page.setDefaultTimeout(9000);
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === "/api/workspace"),
    page.goto("/signin-with-chatgpt"),
  ]);
  let snapshot = await response.json();
  if(!snapshot.workspace){
    const [demo]=await Promise.all([
      page.waitForResponse(r=>r.url().includes('/api/workspace?mode=dashboard')&&r.ok()),
      page.getByRole('button',{name:'Explore sample data'}).click()
    ]);
    snapshot=await demo.json();
  }
  assert.equal(snapshot.workspace?.demo,1);
  assert.ok(snapshot.metrics.length);
  const download = await page.request.get("/api/export?workspace="+snapshot.workspace.id);
  assert.equal(download.status(),200);
  assert.match(download.headers()["content-type"],/text\/csv/);
  assert.match(await download.text(),/SMS shipment notifications/);
  await page.route("**/api/changes?*",route=>{
    const url=new URL(route.request().url());
    url.searchParams.set("limit","2");
    return route.continue({url:url.href});
  });
  await page.getByRole("button",{name:/^Change requests/}).press("Enter");
  await page.getByText(/Page 1 · Showing 2/).waitFor();
  for(const [name,status] of [["Human review","review"],["Clarification","clarification"],["All requests","all"]]){
    const [result]=await Promise.all([
      page.waitForResponse(r=>r.url().includes("/api/changes?")&&new URL(r.url()).searchParams.get("status")===status),
      page.getByRole("tab",{name,exact:true}).press("Enter"),
    ]);
    assert.equal(result.status(),200);
  }
  await page.getByText(/Page 1 · Showing 2/).waitFor();
  const titles = page.locator(".request-title");
  const first = await titles.allTextContents();
  await page.getByRole("button",{name:"Older requests"}).press("Enter");
  await page.getByText(/Page 2 · Showing 2/).waitFor();
  assert.notDeepEqual(await titles.allTextContents(),first);
  const search=page.getByLabel("Search requests");
  await search.fill("no such request");
  await page.getByText(/No matching requests/).waitFor();
  await search.fill("orbit logistics");
  await page.getByText(/Page 1 · Showing 1/).waitFor();
  assert.deepEqual(await titles.allTextContents(),["SMS shipment notifications"]);
  await titles.first().press("Enter");
  await page.getByRole("dialog").getByText("Request history").waitFor();
  await page.locator(".detail-event").first().waitFor();
});

test("local owner signs in, invites and revokes, then signs out",async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({baseURL:"http://localhost:5173"});
  page.setDefaultTimeout(12000);
  await page.goto("/");
  const login=page.getByRole("link",{name:/Sign in or create/});
  const [result]=await Promise.all([
    page.waitForResponse(r=>new URL(r.url()).pathname==="/api/workspace"&&r.ok()),
    login.click(),
  ]);
  const data=await result.json();
  assert.equal(data.workspace?.demo,1);
  assert.equal(data.workspace.role,"owner");
  await page.getByRole("button",{name:"Team access"}).click();
  await page.getByText("AI usage and configuration",{exact:true}).click();
  await page.getByText(/Hourly limits/).waitFor();
  await page.getByRole("button",{name:"Refresh usage"}).click();
  await page.getByRole("button",{name:"Invite teammate"}).click();
  const email="fixture-"+crypto.randomUUID()+"@example.test";
  await page.locator('input[name="email"]').fill(email);
  await page.getByRole("button",{name:"Create invitation"}).click();
  const recipient=page.getByText(email,{exact:true});
  await recipient.waitFor();
  const [revoked]=await Promise.all([
    page.waitForResponse(r=>r.request().method()==="PATCH" && r.url().includes("/api/invitations")),
    recipient.locator("../..").getByRole("button",{name:"Revoke"}).click(),
  ]);
  assert.equal(revoked.status(),200);
  await recipient.waitFor({state:"hidden"});
  await page.getByText("Organization settings",{exact:true}).click();
  assert.equal(await page.getByLabel("Currency",{exact:false}).first().isDisabled(),true);
  await page.getByText('Document retention',{exact:true}).click();
  const days=page.getByLabel('Minimum retention in days');
  const previous=await days.inputValue();
  for(const value of [previous==='1'?'2':'1',previous]){
    if(Number(value)<Number(await days.inputValue()))page.once('dialog',d=>d.accept());
    await days.fill(value);
    const [saved]=await Promise.all([
      page.waitForResponse(r=>r.request().method()==='PATCH'&&r.url().includes('/api/retention')),
      page.getByRole('button',{name:'Save retention'}).click(),
    ]);
    assert.equal(saved.status(),200);
    await page.getByText('Retention saved.').waitFor();
  }
  const logo=page.getByLabel("Logo initials");
  const initial=await logo.inputValue();
  for(const initials of [initial==="QA"?"SL":"QA",initial]){
    await logo.fill(initials);
    const [saved]=await Promise.all([
      page.waitForResponse(r=>r.request().method()==="PATCH" && r.url().includes("/api/settings")),
      page.getByRole("button",{name:"Save organization settings"}).click(),
    ]);
    assert.equal(saved.status(),200);
    await logo.waitFor({state:"hidden"});
    await page.getByText("Organization settings",{exact:true}).click();
    assert.equal(await logo.inputValue(),initials);
  }
  for(const origin of ['null','https://other.invalid']){
    const blocked=await page.request.post('/api/auth/logout',{headers:{Origin:origin},maxRedirects:0});
    assert.equal(blocked.status(),403);
  }
  const [logout]=await Promise.all([
    page.waitForResponse(r=>r.url().endsWith('/api/auth/logout')),
    page.getByRole("button",{name:"Sign out"}).click()
  ]);
  assert.equal(await logout.request().headerValue('origin'),'http://localhost:5173');
  assert.equal(logout.status(),303);
  await login.waitFor();
  assert.equal((await page.request.get('/api/workspace')).status(),401);
  await page.reload();
  await login.waitFor();
  assert.equal((await page.request.get('/api/workspace')).status(),401);
});

test("client directory links a fictional project and retains contact permissions",async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({baseURL:"http://localhost:5173",viewport:{width:1280,height:800}});
  const [response]=await Promise.all([
    page.waitForResponse(r=>new URL(r.url()).pathname==="/api/workspace"),
    page.goto("/signin-with-chatgpt"),
  ]);
  const data=await response.json();
  assert.equal(data.workspace?.demo,1);
  const open=async()=>{
    await page.getByRole("button",{name:"Clients",exact:true}).click();
    await page.getByLabel("Find a company").fill("Orbit Logistics");
    await page.getByRole("heading",{name:"Orbit Logistics"}).waitFor();
  };
  await open();
  const mailbox="billing@example.test";
  if(await page.getByText(mailbox,{exact:true}).count()){
    await page.getByText(mailbox,{exact:true}).locator("../..").getByRole("button",{name:"Edit contact"}).click();
  }else{
    await page.getByRole("button",{name:"Add contact"}).click();
    await page.getByLabel("Contact email",{exact:true}).fill(mailbox);
  }
  await page.getByLabel("Full name").fill("Billing fixture");
  await page.getByLabel("Billing contact").check();
  await page.getByRole("button",{name:"Save contact"}).click();
  await page.getByText("Client saved.").waitFor();
  await page.reload();
  await open();
  await page.getByText(mailbox,{exact:true}).waitFor();
  await page.getByText("Active · Unverified · Billing",{exact:true}).waitFor();
});

test("owner edits milestones and restores an archived project",async t=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const page=await browser.newPage({baseURL:"http://localhost:5173",viewport:{width:1280,height:800}});
  const [response]=await Promise.all([
    page.waitForResponse(r=>new URL(r.url()).pathname==="/api/workspace"),
    page.goto("/signin-with-chatgpt"),
  ]);
  const data=await response.json();
  assert.equal(data.workspace?.demo,1);
  const button=name=>page.getByRole("button",{name,exact:true});
  const name="Plan "+crypto.randomUUID().slice(0,8);
  const created=await page.request.post("/api/projects?workspace="+data.workspace.id,{
    headers:{Origin:"http://localhost:5173"},
    data:{name,client:"Plan test",client_email:"plan@example.test",scope:"Two review rounds.",budget:120000,rate:1000,due_date:"2028-05-01"}
  });
  assert.equal(created.status(),201);
  await button("Projects & scope").click();
  const open=async status=>{
    await page.getByLabel("Project status").selectOption(status);
    await page.getByLabel("Search projects").fill(name);
    await page.getByRole("article").filter({hasText:name}).getByRole("button",{name:"Project details"}).click();
  };
  const save=async label=>{
    const [response]=await Promise.all([
      page.waitForResponse(r=>r.request().method()==="PATCH"&&r.url().includes("/api/projects")),
      button(label).click(),
    ]);
    assert.equal(response.status(),200);
    await page.getByRole("dialog").waitFor({state:"hidden"});
  };
  await open("current");
  await button("Add milestone").click();
  await page.getByLabel("Milestone 1",{exact:true}).fill("Hand over documentation");
  await save("Save project");
  await open("current");
  page.once("dialog",dialog=>dialog.accept());
  await save("Archive project");
  await open("archived");
  assert.equal(await page.getByLabel("Milestone 1",{exact:true}).isDisabled(),true);
  await save("Restore project");
  await open("current");
  assert.equal(await page.getByLabel("Milestone 1",{exact:true}).inputValue(),"Hand over documentation");
});
