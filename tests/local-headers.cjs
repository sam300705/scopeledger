// Run against the locally built Worker only. No credentials or tenant data.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const port=Number(process.env.LOCAL_WORKER_PORT||8794);
assert.ok(Number.isInteger(port)&&port>0&&port<=65535);
for(const path of ['/','/portal']){
  test('built Worker applies page policy on '+path,async()=>{
    const response=await fetch('http://127.0.0.1:'+port+path,{redirect:'error'});
    await response.body?.cancel();
    assert.equal(response.status,200);
    const h=response.headers;
    assert.equal(h.get('referrer-policy'),'no-referrer');
    assert.equal(h.get('x-content-type-options'),'nosniff');
    for(const feature of ['camera','microphone','geolocation']){
      assert.ok(h.get('permissions-policy')?.includes(feature+'=()'),feature);
    }
    for(const directive of ['base-uri','object-src','frame-src']){
      assert.ok(h.get('content-security-policy')?.includes(directive+" 'none'"),directive);
    }
  });
}
