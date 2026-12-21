const {test}=require("node:test");
const assert=require("node:assert/strict");
const {chromium}=require("playwright");

test("SIMULATED static dashboard works offline with keyboard access and without source disclosure",async t=>{
  const {dashboard}=await import("../research/evaluation/dashboard.mjs");
  const {evaluate}=await import("../research/evaluation/evaluate.mjs");
  const {simulatedInput}=await import("../research/evaluation/dataset.mjs");
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  for(const width of [360,1220]){
    const input=simulatedInput();
    if(width===360)input.arms[1].outputs[0].response.citations[0].id="unauthorized-anchor";
    const {report}=evaluate(input,{replicates:100});
    const trap='<img src="https://invalid.invalid/x" onerror="window.leak=1">';
    report.dataset.provenance+=trap;
    const html=dashboard(report);
    assert.doesNotMatch(html,/unauthorized-anchor|SIMULATED — Four acceptances|<script|<img/);
    assert(!html.includes(input.arms[0].outputs[0].assignment.request));
    const page=await browser.newPage({offline:true,viewport:{width,height:900}});
    page.setDefaultTimeout(3000);
    const requests=[];
    page.on("request",r=>requests.push(r.url()));
    await page.setContent(html);
    assert.equal(await page.textContent(".warning"),"SIMULATED — NOT INDEPENDENT HUMAN EVIDENCE");
    assert.ok((await page.textContent("header")).includes(trap));
    assert.equal(await page.locator(".blocked").count(),width===360?1:0);
    assert.equal(await page.locator("main section").count(),8);
    assert.equal(await page.locator("table:not(:has(caption))").count(),0);
    await page.focus("summary");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("details table:visible").count(),4);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    const text=await page.textContent("main");
    assert.match(text,/Matched estimates and 95% percentile intervals/);
    assert.match(text,/Model Abstention/);
    assert.match(text,/no measured reviewer costs/);
    assert.match(text,/Unavailable/);
    assert.doesNotMatch(text,/\b(?:NaN|undefined|Infinity)\b/);
    assert.deepEqual(requests,[]);
    await page.close();
  }
});
