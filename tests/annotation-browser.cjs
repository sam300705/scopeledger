const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const {chromium}=require("playwright");

test("SIMULATED offline A, B and independent adjudication on mobile and desktop",async t=>{
  const {packet,validate}=await import("../research/annotation/schema.mjs");
  const {render}=await import("../research/annotation/form.mjs");
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  t.after(()=>browser.close());
  const passes={};
  const injection="</script><script>window.untrusted=true</script>";
  for(const slot of ["A","B","J"]){
    const judge=slot==="J",unknown=slot==="B";
    const p=packet("l2",slot);
    const html=render(p,judge?passes:null);
    if(!judge){
      assert.doesNotMatch(html,/June 10|German manual|window.untrusted/);
      assert.throws(()=>render(p,passes));
      assert.throws(()=>render({...p,key:"private"}));
    }
    const page=await browser.newPage({offline:true,viewport:{width:slot==="A"?1220:360,height:800}});
    page.setDefaultTimeout(4000);
    const errors=[],requests=[],downloads=[];
    page.on("pageerror",error=>errors.push(error));
    page.on("request",request=>requests.push(request.url()));
    page.on("download",file=>downloads.push(file));
    await page.setContent(html);
    assert.deepEqual(errors,[]);
    assert.equal(await page.isVisible("#opinions"),judge);
    if(judge){
      const flags=await page.locator("#differences .flag h3").allTextContents();
      for(const key of ["citations","label","covered","question"])assert.ok(flags.some(v=>v.startsWith(key)));
      assert.ok((await page.textContent("#differences")).includes(injection));
      assert.equal(await page.evaluate(()=>window.untrusted),undefined);
    }
    const select=(name,value)=>page.selectOption("[name="+name+"]",value);
    const fill=(name,value)=>page.fill("[name="+name+"]",value);
    await select("completeness",unknown?"uncertain":"complete");
    await select("work","new");
    await select("confidence","medium");
    await select("label",unknown?"INSUFFICIENT_EVIDENCE":judge?"IN_SCOPE":"PARTIALLY_IN_SCOPE");
    assert.equal(await page.isVisible("#allocation"),!unknown);
    if(unknown)await fill("question","Which pages count?");
    else{
      await fill("covered",judge?"2":"1");
      await fill("excess",judge?"0":"1");
    }
    await fill("exception","None");
    await fill("next","Check the complete ledger");
    await fill("rationale","SIMULATED source review "+injection);
    await page.click("button[type=submit]");
    assert.match(await page.textContent("#error"),/cite/i);
    const row=page.locator(".record").first();
    await row.locator("select").selectOption(unknown?"oppose":"support");
    await row.locator("input").first().fill("2");
    await row.locator("[data-end]").fill("6");
    assert.equal(await row.locator("output").textContent(),"“Café”");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.click("button[type=submit]");
    await page.keyboard.press("Escape");
    assert.equal(await page.isVisible("#confirm"),false);
    await page.click("button[type=submit]");
    const [download]=await Promise.all([page.waitForEvent("download"),page.click("#finalize")]);
    const r=JSON.parse(readFileSync(await download.path(),"utf8"));
    validate(p,r);
    assert.equal(r.citations[0].quote,"Café");
    assert.equal(r.covered,unknown?null:judge?2:1);
    assert.equal(await page.isDisabled("button[type=submit]"),true);
    await page.evaluate(()=>document.querySelector("form").requestSubmit());
    assert.equal(downloads.length,1);
    assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
    passes[slot]=r;
    await page.close();
  }
});
