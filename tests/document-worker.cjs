// Use Wrangler's own installed emulator against an isolated, disposable D1 and R2.
const {test}=require("node:test");
const {createHash}=require("node:crypto");
const {resolve}=require("node:path");
const {readFileSync,readdirSync}=require("node:fs");
const assert=require("node:assert/strict");
const {Miniflare}=require(require.resolve("miniflare",{paths:[require.resolve("wrangler")]}));

test("scheduled extraction moves a verified original from D1 staging to private R2",async t=>{
  const mf=new Miniflare({
    modules:true,scriptPath:resolve(process.env.WORKER_PATH||"outputs/docworker/documents.js"),
    compatibilityDate:"2026-01-01",compatibilityFlags:["nodejs_compat"],
    d1Databases:["DB"],r2Buckets:["PRIVATE_DOCUMENTS"],
    bindings:{DOCUMENT_SCAN_REQUIRED:"false"},
  });
  t.after(()=>mf.dispose());
  const db=await mf.getD1Database("DB");
  for(const name of readdirSync("drizzle").filter(n=>n.endsWith(".sql")).sort()){
    for(const statement of readFileSync("drizzle/"+name,"utf8").split("--> statement-breakpoint")){
      if(statement.trim())await db.prepare(statement).run();
    }
  }
  await db.prepare("INSERT INTO workspaces(id,owner_id,name,currency,created_at) VALUES('w','user','Synthetic','USD','2026')").run();
  await db.prepare("INSERT INTO projects(id,workspace_id,name,client,client_email,scope,budget,rate,due_date,created_at) VALUES('p','w','Test','Company','test@example.test','Agreement',100,20,'2027-01-01','2026')").run();
  const bytes=new TextEncoder().encode("Includes two dashboards.");
  const hash=createHash("sha256").update(bytes).digest("hex");
  const key="sources/w/p/s";
  await db.prepare(`INSERT INTO contract_sources
    (id,workspace_id,project_id,filename,kind,sha256,original,revision,status,uploaded_by,created_at,object_key)
    VALUES('s','w','p','source.txt','Agreement',?,?,1,'uploaded','user','2026',?)`).bind(hash,bytes,key).run();
  const worker=await mf.getWorker();
  const delivery=await worker.queue("local-documents",[{id:"wake",timestamp:new Date(),body:{kind:"drain"},attempts:1}]);
  assert.equal(delivery.outcome,"ok");
  assert.equal((await db.prepare("SELECT status FROM contract_sources WHERE id='s'").first()).status,"ready");
  await worker.scheduled();
  await worker.scheduled();
  const row=await db.prepare("SELECT status,attempts,length(original) AS bytes,clauses FROM contract_sources").first();
  assert.equal(row.status,"ready");
  assert.equal(row.attempts,1);
  assert.equal(row.bytes,0);
  assert.equal(JSON.parse(row.clauses)[0].text,"Includes two dashboards.");
  const notices=await db.prepare("SELECT topic,state,attempts FROM notifications").all();
  assert.deepEqual(notices.results,[{topic:"Document ready",state:"disabled",attempts:1}]);
  const bucket=await mf.getR2Bucket("PRIVATE_DOCUMENTS");
  assert.equal(await (await bucket.get(key)).text(),"Includes two dashboards.");
  assert.equal((await db.prepare("SELECT count(*) AS n FROM events").first()).n,1);
});
