const {test}=require("node:test");
const assert=require("node:assert/strict");
const base="http://127.0.0.1:8794/api/";
for(const [path,status] of [["health","ok"],["ready","ready"]]){
  test("built "+path+" exposes only noncached status", async()=>{
    const r=await fetch(base+path,{redirect:"error"});
    assert.equal(r.status,200);
    assert.equal(r.headers.get("cache-control"),"no-store");
    assert.deepEqual(await r.json(),{status});
  });
}
test("independent deployment denies anonymous workspace reads",async()=>{
  const response=await fetch(base+"workspace",{redirect:"error"});
  assert.equal(response.status,401);
});
