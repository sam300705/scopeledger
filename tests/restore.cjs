const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');

test('offline restore check flags stale privacy records without changing either snapshot',async t=>{
  const {reconcileRestore}=await import('../scripts/reconcile-restore.mjs');
  const dir=fs.mkdtempSync(join(tmpdir(),'scopeledger-restore-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const live=join(dir,'reference.sqlite'),copy=join(dir,'candidate.sqlite');
  const db=new DatabaseSync(live);
  for(const file of fs.readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+file,'utf8'));
  db.exec("INSERT INTO users(id,issuer,subject,email,created_at) VALUES('a','test','one','private@example.test','2026')");
  db.exec("INSERT INTO sessions VALUES('synthetic','a','test',100)");
  db.exec("INSERT INTO deletion_requests VALUES('request','a','2026',NULL)");
  db.exec("VACUUM INTO '"+copy.replaceAll("'","''")+"'");
  db.exec("INSERT INTO closed_accounts VALUES('a','request','2026')");
  db.exec("INSERT INTO retired_sources VALUES('source','workspace','project','digest','2026')");
  db.close();
  const before=[live,copy].map(file=>fs.readFileSync(file));
  const report=reconcileRestore(live,copy);
  assert.equal(report.requiresReview,true);
  for(const key of ['restoredSessions','restoredAccounts','missingClosures','missingRemovalRecords'])assert.equal(report.counts[key],1);
  assert.doesNotMatch(JSON.stringify(report),/private@example/);
  assert.equal(reconcileRestore(live,live).requiresReview,false);
  assert.deepEqual([live,copy].map(file=>fs.readFileSync(file)),before);
});
