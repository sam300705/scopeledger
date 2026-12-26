const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME || '/usr/bin/chromium'})
  try {
    const page=await browser.newPage({offline:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.setContent(require("node:fs").readFileSync(__dirname+"/report.html","utf8"))
    assert.equal(await page.locator('details').count(),716)
    await page.selectOption('#status',{label:'Regression'})
    assert.equal(await page.locator('details').count(),21)
    await page.selectOption('#family',{label:'conflict'})
    assert.equal(await page.locator('details').count(),10)
    await page.fill('#search','Kestrel on coral')
    await page.locator('summary').first().click({timeout:2000})
    await page.waitForSelector('details strong',{timeout:2000})
    assert.equal(await page.locator('details strong').count(),2)
    assert.deepEqual(errors,[])
    console.log('Offline report filters, search, expansion and gold labels passed')
  } finally {await browser.close()}
})()
