// Execute the actual TypeScript API routes against SQLite, with only the hosting
// identity transport and D1 adapter substituted. No production authentication bypass.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const database=new DatabaseSync(':memory:');
database.exec('PRAGMA foreign_keys=ON');
for(const name of fs.readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort())database.exec(fs.readFileSync('drizzle/'+name,'utf8'));
let user={id:'alice',email:'alice@example.com'};
let sessionCookie="";
const env={AUTH_MODE:"sites",DB:{prepare(sql){return {args:[],bind(...args){this.args=args;return this},async first(){return database.prepare(sql).get(...this.args)||null},async all(){return {results:database.prepare(sql).all(...this.args)}},_run(){const stmt=database.prepare(sql);if(/^SELECT/i.test(sql.trim()))return {results:stmt.all(...this.args),meta:{changes:0}};const r=stmt.run(...this.args);return {results:[],meta:{changes:Number(r.changes)}}}}},async batch(statements){database.exec('BEGIN');try{const result=statements.map(s=>s._run());database.exec('COMMIT');return result}catch(e){database.exec('ROLLBACK');throw e}}}};
const cache=new Map();
function load(file){const abs=path.resolve(file);if(cache.has(abs))return cache.get(abs).exports;const mod={exports:{}};cache.set(abs,mod);const code=ts.transpileModule(fs.readFileSync(abs,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;const req=(name)=>{if(name==='cloudflare:workers')return {env};if(name==='next/headers')return {headers:async()=>new Headers(user?{cookie:sessionCookie,'oai-authenticated-user-id':user.id,'oai-authenticated-user-email':user.email}:{})};if(name==='next/navigation')return {redirect:()=>{throw Error('Unexpected redirect')}};if(name.startsWith('@/'))return load(name.slice(2)+'.ts');if(name.startsWith('.'))return load(path.join(path.dirname(abs),name)+'.ts');return require(name)};new Function('require','module','exports',code)(req,mod,mod.exports);return mod.exports;}
const workspace=load('app/api/workspace/route.ts'),projects=load('app/api/projects/route.ts'),changes=load('app/api/changes/route.ts'),members=load('app/api/members/route.ts'),exporter=load('app/api/export/route.ts'),domain=load('lib/domain.ts');
function req(route,method='GET',payload,extra={}){return new Request('https://scopeledger.test/api/'+route,{method,headers:{'Content-Type':'application/json',Origin:'https://scopeledger.test',...extra},body:payload===undefined?undefined:JSON.stringify(payload)})}
let wid,pid,cid;
const project={name:'Delivery portal',client:'Client A',client_email:'client@example.com',scope:'Shipment listing and invoice download. No SMS.',budget:10000000,rate:250000,due_date:'2026-12-01'};
const change={title:'Add SMS tracking',description:'Add SMS notifications excluded from original scope.',source:'Client email dated 14 September 2026',minutes:95,delay_days:2,due_date:'2026-10-01'};
test('API lifecycle, access control, export, and transactional history',async t=>{
 await t.test('anonymous requests are rejected without disclosing records',async()=>{user=null;const r=await workspace.GET(req('workspace'));assert.equal(r.status,401);user={id:'alice',email:'alice@example.com'}});
 await t.test('read does not create a workspace',async()=>{const r=await workspace.GET(req('workspace'));assert.equal(r.status,200);assert.equal((await r.json()).workspaces.length,0)});
 await t.test('create workspace and read persisted empty records',async()=>{const r=await workspace.POST(req('workspace','POST',{name:'Alice Studio',currency:'INR',demo:false}));assert.equal(r.status,201);wid=(await r.json()).id;const data=await (await workspace.GET(req('workspace?id='+wid))).json();assert.equal(data.workspace.role,'owner');assert.equal(data.events.length,1)});
 await t.test('cross-origin writes are rejected',async()=>{const r=await projects.POST(req('projects?workspace='+wid,'POST',project,{Origin:'https://evil.test'}));assert.equal(r.status,403)});
 await t.test('invalid dates and negative prices are rejected',async()=>{for(const v of [{...project,due_date:'2026-02-31'},{...project,budget:-100}])assert.equal((await projects.POST(req('projects?workspace='+wid,'POST',v))).status,400)});
 await t.test('project stores the immutable baseline',async()=>{const r=await projects.POST(req('projects?workspace='+wid,'POST',project));assert.equal(r.status,201);pid=(await r.json()).id;assert.equal(database.prepare('SELECT scope FROM projects WHERE id=?').get(pid).scope,project.scope)});
 await t.test('tenant isolation hides another company from signed-in outsiders',async()=>{user={id:'bob',email:'bob@example.com'};assert.equal((await workspace.GET(req('workspace?id='+wid))).status,404);assert.equal((await exporter.GET(req('export?workspace='+wid))).status,404);assert.equal((await changes.POST(req('changes?workspace='+wid,'POST',{...change,project_id:pid}))).status,404);user={id:'alice',email:'alice@example.com'}});
 await t.test('foreign project IDs are rejected even for an owner',async()=>{assert.equal((await changes.POST(req('changes?workspace='+wid,'POST',{...change,project_id:'another-tenant'}))).status,404)});
 await t.test('estimate is calculated server-side in integer minor units',async()=>{const r=await changes.POST(req('changes?workspace='+wid,'POST',{...change,project_id:pid}));assert.equal(r.status,201);cid=(await r.json()).id;const row=database.prepare('SELECT * FROM changes WHERE id=?').get(cid);assert.equal(row.amount,395833);assert.equal(row.rate,250000);assert.equal(row.status,'pending');assert.equal((await changes.POST(req('changes?workspace='+wid,'POST',{...change,project_id:pid,amount:1}))).status,400)});
 await t.test('approval requires evidence and an approver email',async()=>{assert.equal((await changes.PATCH(req('changes?workspace='+wid,'PATCH',{id:cid,version:1,status:'approved',evidence:'',approver:''}))).status,400)});
 await t.test('viewer can read but cannot change or grant access',async()=>{assert.equal((await members.POST(req('members?workspace='+wid,'POST',{email:'viewer@example.com',role:'viewer'}))).status,200);user={id:'viewer',email:'viewer@example.com'};assert.equal((await workspace.GET(req('workspace?id='+wid))).status,200);assert.equal((await projects.POST(req('projects?workspace='+wid,'POST',project))).status,403);assert.equal((await members.POST(req('members?workspace='+wid,'POST',{email:'intruder@example.com',role:'reviewer'}))).status,403);user={id:'alice',email:'alice@example.com'}});
 await t.test('editor cannot approve, reviewer can',async()=>{await members.POST(req('members?workspace='+wid,'POST',{email:'editor@example.com',role:'editor'}));user={id:'editor',email:'editor@example.com'};const payload={id:cid,version:1,status:'approved',evidence:'Client approved the quoted fee and scope by email on 14 September.',approver:'client@example.com'};assert.equal((await changes.PATCH(req('changes?workspace='+wid,'PATCH',payload))).status,403);user={id:'alice',email:'alice@example.com'};await members.POST(req('members?workspace='+wid,'POST',{email:'reviewer@example.com',role:'reviewer'}));user={id:'reviewer',email:'reviewer@example.com'};assert.equal((await changes.PATCH(req('changes?workspace='+wid,'PATCH',payload))).status,200);user={id:'alice',email:'alice@example.com'}});
 await t.test('stale approvals do not mutate history',async()=>{const before=database.prepare('SELECT COUNT(*) AS n FROM events').get().n;assert.equal((await changes.PATCH(req('changes?workspace='+wid,'PATCH',{id:cid,version:1,status:'approved',evidence:'Duplicate stale approval evidence.',approver:'client@example.com'}))).status,409);assert.equal(database.prepare('SELECT COUNT(*) AS n FROM events').get().n,before)});
 await t.test('delivery preserves approval evidence and adds separate delivery history',async()=>{const before=database.prepare('SELECT evidence FROM changes WHERE id=?').get(cid).evidence;const r=await changes.PATCH(req('changes?workspace='+wid,'PATCH',{id:cid,version:2,status:'delivered',evidence:'Delivered to client staging environment on 15 September.'}));assert.equal(r.status,200);const row=database.prepare('SELECT * FROM changes WHERE id=?').get(cid);assert.equal(row.status,'delivered');assert.equal(row.version,3);assert.equal(row.evidence,before);assert.match(database.prepare("SELECT detail FROM events WHERE entity_id=? AND action='Status: delivered'").get(cid).detail,/staging environment/)});
 await t.test('terminal requests cannot be approved again',async()=>{assert.equal((await changes.PATCH(req('changes?workspace='+wid,'PATCH',{id:cid,version:3,status:'approved',evidence:'Cannot approve terminal delivery again.',approver:'client@example.com'}))).status,403)});
 await t.test('CSV exports contain real records and neutralize formula injection',async()=>{const r=await exporter.GET(req('export?workspace='+wid));assert.equal(r.status,200);assert.match(await r.text(),/395833/);assert.equal(domain.csvCell('=HYPERLINK("evil")'),'"\'=HYPERLINK(""evil"")"');assert.equal(domain.csvCell('\t+cmd'),'"\'\t+cmd"');const audit=await (await exporter.GET(req('export?workspace='+wid+'&type=audit'))).text();assert.match(audit,/Status: delivered/)});
 await t.test('revoking access removes it immediately',async()=>{assert.equal((await members.DELETE(req('members?workspace='+wid,'DELETE',{email:'viewer@example.com'}))).status,200);user={id:'viewer',email:'viewer@example.com'};assert.equal((await workspace.GET(req('workspace?id='+wid))).status,404);user={id:'alice',email:'alice@example.com'}});
 await t.test('sample data is explicitly flagged and separated',async()=>{const r=await workspace.POST(req('workspace','POST',{name:'Demo',currency:'INR',demo:true}));assert.equal(r.status,201);const id=(await r.json()).id;const d=await (await workspace.GET(req('workspace?id='+id))).json();assert.equal(d.workspace.demo,1);assert.equal(d.projects.length,3);assert.equal(d.changes.length,5);assert.match(d.changes.find(c=>c.status==='approved').evidence,/Fictional/);const original=await (await workspace.GET(req('workspace?id='+wid))).json();assert.equal(original.projects.length,1);assert.equal(original.changes.length,1)});
 await t.test('SQLite foreign keys and indexed isolation queries are enabled',()=>{assert.equal(database.prepare('PRAGMA foreign_keys').get().foreign_keys,1);const plan=database.prepare('EXPLAIN QUERY PLAN SELECT * FROM changes WHERE workspace_id=?').all(wid);assert.ok(plan.some(x=>x.detail.includes('idx_changes_workspace')))});
});

test('history pages preserve equal timestamps, workspace and entity boundaries', async () => {
  const events = load('app/api/events/route.ts');
  const read = query => events.GET(req('events?workspace='+wid+query));
  const insert = database.prepare('INSERT INTO events VALUES(?,?,?,?,?,?,?)');
  const at = '2030-01-01T00:00:00.000Z';
  for (let i=0; i<505; i++) {
    insert.run('event-'+String(i).padStart(3,'0'),wid,'fixture','Added','test','fixture',at);
  }
  const page = await (await read('&entity=fixture&limit=100')).json();
  assert.equal(page.items.length,100);
  assert.equal(page.items[0].id,'event-504');
  insert.run('event-999',wid,'fixture','Added','test','newer',at);
  const ids = page.items.map(row=>row.id);
  let cursor = page.next_cursor;
  while (cursor) {
    const next = await (await read('&entity=fixture&limit=100&cursor='+cursor)).json();
    ids.push(...next.items.map(row=>row.id));
    assert.ok(ids.length<=505);
    cursor = next.next_cursor;
  }
  assert.deepEqual(ids,Array.from({length:505},(_,i)=>'event-'+String(504-i).padStart(3,'0')));
  const all = await (await read('')).json();
  assert.equal(all.items.length,50);
  const other = database.prepare('SELECT id FROM workspaces WHERE demo=1').get().id;
  const isolated = await events.GET(req('events?workspace='+other+'&entity=fixture'));
  assert.deepEqual((await isolated.json()).items,[]);
  for (const query of ['&limit=0','&limit=101','&limit=1.5','&cursor=bad','&entity='])
    assert.equal((await read(query)).status,400);
  const original = user;
  try {
    user={id:'viewer',email:'viewer@example.com'};
    assert.equal((await read('&cursor='+page.next_cursor)).status,404);
    user=null;
    assert.equal((await read('')).status,401);
  } finally { user=original; }
});

test('unexpected errors correlate with redacted logs',async t=>{
  const log = t.mock.method(console,'error',()=>{});
  const result = load('lib/server.ts').failure(new Error('private contract'));
  assert.equal(result.status,503);
  const body=await result.json();
  assert.ok(body.reference);
  assert.deepEqual(log.mock.calls[0].arguments,[
    JSON.stringify({event:'operation_failed',status:503,reference:body.reference})
  ]);
  assert.doesNotMatch(JSON.stringify(body),/private contract/);
});

test('request filters leave commercial totals and project counts intact',()=>{
  const { summarize, total } = load('tests/reference-summary.ts');
  const projects = [{id:'a',client:'Orbit'}, {id:'b',client:'Other'}];
  const changes = ['pending','approved','delivered','rejected','withdrawn','pending']
    .map((status,i)=>({status,amount:101+i,project_id:i===2?'b':'a',
      due_date:i===5?'2026-01-02':'2026-01-01',title:'Request '+i}));
  const result = summarize(changes,projects,{
    today:'2026-01-02',filter:'overdue',projectFilter:'a',search:'ORBIT'
  });
  assert.deepEqual(result.filtered,[changes[0]]);
  assert.deepEqual(result.overdue,[changes[0]]);
  assert.equal(total(result.pending),207);
  assert.equal(total(result.approved),205);
  assert.deepEqual(result.byProject.get('a'),{count:5,approvedAmount:102});
  assert.deepEqual(result.byProject.get('b'),{count:1,approvedAmount:103});
});

test('all role and status pairs enforce the decision matrix',()=>{
  const allowed = {
    owner:['pending:approved','pending:rejected','pending:withdrawn','approved:delivered'],
    reviewer:['pending:approved','pending:rejected'],
    editor:['pending:withdrawn','approved:delivered'],
    viewer:[],
  };
  const states=['pending','approved','rejected','withdrawn','delivered'];
  for(const [role,edges] of Object.entries(allowed))
    for(const from of states) for(const to of states)
      assert.equal(domain.canTransition(role,from,to),edges.includes(from+':'+to));
  assert.equal(domain.estimateAmount(1,30),1);
  assert.equal(domain.estimateAmount(600000,100000000),1000000000000);
});

test('Sites adapter keeps provider subject separate from normalized email',async()=>{
  const {chatGPTSitesIdentityProvider} = load('lib/identity.ts');
  const saved = user;
  try {
    user = {id:'immutable-123',email:'Case@Example.com'};
    const actor = await chatGPTSitesIdentityProvider.getUser();
    assert.equal(actor.userId,'immutable-123');
    assert.equal(actor.email,'case@example.com');
    assert.equal(actor.provider,'chatgpt-sites');
    user = null;
    assert.equal(await chatGPTSitesIdentityProvider.getUser(),null);
  } finally { user = saved; }
});

test('paged register and bounded dashboard agree with the full workspace', async () => {
  const {dashboardTotals} = load('features/requests/summary.ts');
  const {summarize,total} = load('tests/reference-summary.ts');
  const demo = database.prepare('SELECT id FROM workspaces WHERE demo=1').get().id;
  const snapshot = async mode => (await workspace.GET(req('workspace?id='+demo+mode))).json();
  const original = await snapshot('');
  const projectId = original.projects[0].id;
  const at = '2025-01-01T00:00:00.000Z';
  const insert = database.prepare(`INSERT INTO changes
    (id,workspace_id,project_id,title,description,source,minutes,rate,amount,delay_days,due_date,status,created_by,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for(let i=0;i<120;i++) {
    insert.run('page-'+String(i).padStart(3,'0'),demo,projectId,
      i===46?'100%_coverage':'Item '+i,'Example description','Fixture',60,12500,12500,
      0,'2020-01-01',i%2?'pending':'approved','fixture',at,at);
  }
  const full = await snapshot('');
  const dashboard = await snapshot('&mode=dashboard');
  const expected = summarize(full.changes,full.projects,{
    filter:'all',projectFilter:'all',search:'',today:new Date().toISOString().slice(0,10)
  });
  const totals = dashboardTotals(dashboard.metrics);
  assert.equal(totals.count,125);
  assert.equal(totals.pendingCount,expected.pending.length);
  assert.equal(totals.pendingAmount,total(expected.pending));
  assert.equal(totals.approvedAmount,total(expected.approved));
  assert.equal(totals.overdueCount,expected.overdue.length);
  assert.equal(totals.overdueAmount,total(expected.overdue));
  assert.equal(totals.minutes,[...expected.pending,...expected.approved].reduce((n,c)=>n+c.minutes,0));
  for(const [id,row] of expected.byProject){
    assert.equal(totals.byProject.get(id).approvedAmount,row.approvedAmount);
    assert.equal(totals.byProject.get(id).count,row.count);
  }
  assert.equal(dashboard.events.length,4);
  assert.equal(dashboard.changes.length,5);
  assert.ok(dashboard.changes.every(c=>c.status==='pending' && c.due_date==='2020-01-01'));

  const read = query=>changes.GET(req('changes?workspace='+demo+'&'+query));
  const ids=[];
  let cursor='';
  do {
    const response=await read('limit=25'+(cursor?'&cursor='+cursor:''));
    assert.equal(response.status,200);
    const page=await response.json();
    ids.push(...page.items.map(c=>c.id));
    assert.ok(ids.length<=125);
    cursor=page.next_cursor;
  } while(cursor);
  assert.deepEqual(ids,full.changes.map(c=>c.id));
  const literal=await (await read('search=100%25_&status=approved&project='+projectId)).json();
  assert.deepEqual(literal.items.map(c=>c.id),['page-046']);
  const overdue=await (await read('status=overdue&limit=100')).json();
  assert.equal(overdue.items.length,totals.overdueCount);
  const foreign=await (await read('project='+pid)).json();
  assert.equal(foreign.items.length,0);
  for(const query of ['cursor=bad','status=unknown','limit=101','search='+'a'.repeat(161)])
    assert.equal((await read(query)).status,400);
  const saved=user;
  try {
    user={id:'bob',email:'bob@example.com'};
    assert.equal((await read('')).status,404);
    assert.equal((await workspace.GET(req('workspace?id='+demo+'&mode=dashboard'))).status,404);
    user=null;
    assert.equal((await read('')).status,401);
  } finally { user=saved; }
});

test('team roster pages stay separate from the workspace dashboard',async()=>{
  const read=query=>members.GET(req('members?workspace='+wid+query));
  const dashboard=await (await workspace.GET(req('workspace?id='+wid+'&mode=dashboard'))).json();
  assert.deepEqual(dashboard.members,[]);
  const expected=database.prepare('SELECT id FROM members WHERE workspace_id=? ORDER BY created_at DESC,id DESC').all(wid);
  assert.ok(expected.length>=2);
  const first=await (await read('&limit=1')).json();
  assert.equal(first.items[0].id,expected[0].id);
  const rest=await (await read('&cursor='+first.next_cursor)).json();
  assert.deepEqual(rest.items.map(row=>row.id),expected.slice(1).map(row=>row.id));
  assert.equal((await read('&limit=101')).status,400);
  assert.equal((await read('&cursor=bad')).status,400);
  const saved=user;
  try {
    user={id:'viewer',email:'viewer@example.com'};
    assert.equal((await read('&cursor='+first.next_cursor)).status,404);
    user=null;
    assert.equal((await read('')).status,401);
  } finally {user=saved;}
});

test('CSV exports stream in stable batches without leaking internal audit IDs', async()=>{
  const demo=database.prepare('SELECT id FROM workspaces WHERE demo=1').get().id;
  const response=await exporter.GET(req('export?workspace='+demo));
  const lines=(await response.text()).split('\r\n');
  assert.equal(lines.length,126);
  assert.equal(new Set(lines.slice(1).map(line=>line.split(',')[0])).size,125);
  assert.ok(lines.every(line=>line.endsWith('"INR"')||line.endsWith('"currency"')));
  const audit=await exporter.GET(req('export?workspace='+wid+'&type=audit'));
  const count=database.prepare('SELECT COUNT(*) AS n FROM events WHERE workspace_id=?').get(wid).n;
  database.prepare('INSERT INTO events VALUES(?,?,?,?,?,?,?)')
    .run('later',wid,'new','Later','test','not in this download','2040-01-01T00:00:00.000Z');
  const history=(await audit.text()).split('\r\n');
  assert.equal(history[0],'"entity_id","action","actor","detail","created_at","currency"');
  assert.equal(history.length,count+1);
  assert.equal(history.filter(line=>line.includes('"fixture","Added"')).length,506);
  assert.ok(!history.some(line=>line.includes('not in this download')));
});

test('history download stops if access is withdrawn mid-stream',async()=>{
  const response=await exporter.GET(req('export?workspace='+wid+'&type=audit'));
  const saved=user;
  try {
    user={id:'viewer',email:'viewer@example.com'};
    await assert.rejects(response.text(),e=>e.status===404);
  } finally {user=saved;}
});

test('dashboard payload stays bounded at the 2,000-request pilot limit',async t=>{
  const workspaceId=(await (await workspace.POST(req('workspace','POST',{
    name:'Synthetic load test',currency:'EUR',demo:false
  }))).json()).id;
  const projectId=(await (await projects.POST(req('projects?workspace='+workspaceId,'POST',project))).json()).id;
  const insert=database.prepare(`INSERT INTO changes
    (id,workspace_id,project_id,title,description,source,minutes,rate,amount,delay_days,due_date,status,created_by,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const at='2025-01-01T00:00:00.000Z';
  database.exec('BEGIN');
  try {
    for(let i=0;i<2000;i++) {
      insert.run('load-'+i,workspaceId,projectId,'Request '+i,'X'.repeat(1000),
        'Synthetic email',60,250000,250000,0,'2025-01-02','pending','fixture',at,at);
    }
    database.exec('COMMIT');
  } catch(error) { database.exec('ROLLBACK'); throw error; }
  const url='workspace?id='+workspaceId;
  const full=await (await workspace.GET(req(url))).text();
  const times=[];
  let compact;
  for(let i=0;i<20;i++){
    const start=performance.now();
    compact=await (await workspace.GET(req(url+'&mode=dashboard'))).text();
    times.push(performance.now()-start);
  }
  const data=JSON.parse(compact);
  assert.equal(data.changes.length,5);
  assert.equal(data.metrics[0].pendingCount,2000);
  assert.equal(data.metrics[0].pendingAmount,500000000);
  assert.ok(Buffer.byteLength(compact)<Buffer.byteLength(full)/100);
  times.sort((a,b)=>a-b);
  t.diagnostic(`SQLite response bytes: full ${Buffer.byteLength(full)}, dashboard ${Buffer.byteLength(compact)}. 20 dashboard calls p50 ${times[9].toFixed(2)} ms, p95 ${times[18].toFixed(2)} ms.`);
  const page=await (await changes.GET(req('changes?workspace='+workspaceId+'&limit=25'))).json();
  assert.equal(page.items.length,25);
  assert.ok(page.has_more);
});

test('independent OIDC, organization membership and invitation lifecycle',async t=>{
  const issuer='https://identity.example.test';
  const audience='scopeledger-test';
  Object.assign(env,{AUTH_MODE:'oidc',OIDC_ISSUER:issuer,OIDC_CLIENT_ID:audience,APP_ORIGIN:'https://scopeledger.test'});
  t.after(()=>{env.AUTH_MODE='sites';sessionCookie='';});
  const login=load('app/api/auth/login/route.ts');
  const callback=load('app/api/auth/callback/route.ts');
  const logout=load('app/api/auth/logout/route.ts');
  const invites=load('app/api/invitations/route.ts');
  const {generateKeyPairSync,sign,createHash}=require('node:crypto');
  const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const encode = data=>Buffer.from(JSON.stringify(data)).toString('base64url');
  let authorization,claims;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    switch(String(url)){
      case issuer+'/.well-known/openid-configuration':
        return Response.json({issuer,authorization_endpoint:issuer+'/authorize',token_endpoint:issuer+'/token',
          jwks_uri:issuer+'/keys',id_token_signing_alg_values_supported:['RS256']});
      case issuer+'/keys':
        return Response.json({keys:[{...publicKey.export({format:'jwk'}),kid:'test',alg:'RS256'}]});
      case issuer+'/token': {
        const verifier=new URLSearchParams(options.body).get('code_verifier');
        assert.equal(createHash('sha256').update(verifier).digest('base64url'),authorization.get('code_challenge'));
        const now=Math.floor(Date.now()/1000);
        const content=encode({alg:'RS256',kid:'test'})+'.'+encode({
          iss:issuer,aud:audience,iat:now,exp:now+600,nonce:authorization.get('nonce'),...claims});
        const signature=sign('sha256',Buffer.from(content),privateKey).toString('base64url');
        return Response.json({token_type:'Bearer',access_token:'fixture',id_token:content+'.'+signature});
      }
      default: throw new Error('Unexpected OIDC request');
    }
  });
  async function signIn(sub,email,verified=true,proposal="") {
    claims={sub,email,email_verified:verified};
    const start=await login.GET(req('auth/login?proposal='+encodeURIComponent(proposal)));
    assert.equal(start.status,303);
    authorization=new URL(start.headers.get('location')).searchParams;
    assert.equal(authorization.get('code_challenge_method'),'S256');
    const flow=start.headers.get('set-cookie').split(';')[0];
    const result=await callback.GET(req('auth/callback?code=local&state='+authorization.get('state'),'GET',undefined,{Cookie:flow}));
    if (!verified) {
      assert.equal(result.headers.get('location'),'/?signin=failed');
      return;
    }
    assert.equal(result.headers.get('location'),proposal==='inbox'?'/portal':proposal?'/portal?id='+proposal:'/');
    const issued=result.headers.getSetCookie().find(c=>c.startsWith('__Host-scopeledger='));
    assert.match(issued,/HttpOnly; Secure; SameSite=Lax/);
    sessionCookie=issued.split(';')[0];
    return sessionCookie;
  }
  const get=async id=>workspace.GET(req('workspace'+(id?'?id='+id:'')));
  assert.equal((await get()).status,401);
  await signIn('one','alice@example.com',false);
  assert.equal((await get()).status,401);
  const owner=await signIn('one','alice@example.com',true,crypto.randomUUID());
  assert.equal((await workspace.POST(req('workspace','POST',{name:'Wrong origin',currency:'USD'},{Origin:'https://elsewhere.test'}))).status,403);
  assert.equal((await get(wid)).status,404);
  const org=(await (await workspace.POST(req('workspace','POST',{name:'Independent',currency:'USD'}))).json()).id;
  assert.ok(org);
  const otherOrg=(await (await workspace.POST(req('workspace','POST',{name:'Second',currency:'EUR'}))).json()).id;
  assert.equal((await (await get()).json()).workspaces.length,2);
  assert.equal((await (await get(otherOrg)).json()).workspace.currency,'EUR');
  const memberPath='members?workspace='+org;
  const person={email:'guest@example.com',role:'viewer'};
  const issue=()=>invites.POST(req('invitations?workspace='+org,'POST',person));
  const decide=(id,action)=>invites.PATCH(req('invitations','PATCH',{id,action}));
  assert.equal((await members.POST(req(memberPath,'POST',person))).status,404);
  const first=await issue();
  assert.equal(first.status,201);
  const {id}=await first.json();
  assert.equal((await issue()).status,409);
  assert.equal((await decide(id,'accept')).status,404);
  assert.equal((await decide(id,'revoke')).status,200);
  assert.equal((await decide(id,'accept')).status,404);
  let second=(await (await issue()).json()).id;
  const guest=await signIn('two',person.email,true,'inbox');
  assert.equal((await decide(second,'decline')).status,200);
  sessionCookie=owner;
  const replacement=await issue();
  assert.equal(replacement.status,201);
  second=(await replacement.json()).id;
  sessionCookie=guest;
  assert.equal((await get(org)).status,404);
  assert.equal((await (await invites.GET(req('invitations'))).json())[0].id,second);
  assert.equal((await decide(second,'accept')).status,200);
  assert.equal((await decide(second,'accept')).status,404);
  assert.equal((await (await get(org)).json()).workspace.role,'viewer');
  assert.equal((await get(otherOrg)).status,404);
  assert.equal((await (await get()).json()).workspaces.length,1);
  assert.equal((await issue()).status,403);
  assert.equal((await projects.POST(req('projects?workspace='+org,'POST',project))).status,403);
  const transfer=async email=>{
    const row=database.prepare('SELECT id FROM members WHERE workspace_id=? AND email=?').get(org,email);
    return members.PATCH(req(memberPath,'PATCH',{id:row.id,email}));
  };
  assert.equal((await transfer(person.email)).status,403);
  sessionCookie=owner;
  assert.equal((await transfer(person.email)).status,200);
  assert.equal((await (await get(org)).json()).workspace.role,'editor');
  assert.equal((await issue()).status,403);
  sessionCookie=guest;
  assert.equal((await (await get(org)).json()).workspace.role,'owner');
  assert.equal((await transfer('alice@example.com')).status,200);
  assert.equal(database.prepare("SELECT count(*) n FROM events WHERE workspace_id=? AND action='Ownership transferred'").get(org).n,2);
  await signIn('other',person.email);
  assert.equal((await get(org)).status,404);
  sessionCookie=owner;
  assert.equal((await members.POST(req(memberPath,'POST',{...person,role:'editor'}))).status,200);
  sessionCookie=guest;
  assert.equal((await projects.POST(req('projects?workspace='+org,'POST',project))).status,201);
  sessionCookie=owner;
  assert.equal((await members.DELETE(req(memberPath,'DELETE',{email:person.email}))).status,200);
  const expired=(await (await issue()).json()).id;
  database.prepare('UPDATE organization_invites SET expires_at=0 WHERE id=?').run(expired);
  sessionCookie=guest;
  assert.equal((await decide(expired,'accept')).status,404);
  assert.equal((await get(org)).status,404);
  for(const Origin of ['null','https://foreign.invalid']){
    assert.equal((await logout.POST(req('auth/logout','POST',{}, {Cookie:guest,Origin}))).status,403);
    assert.equal((await get()).status,200);
  }
  const revoked=await logout.POST(req('auth/logout','POST',{}, {Cookie:guest}));
  assert.equal(revoked.status,303);
  assert.equal(revoked.headers.get('location'),'/');
  assert.equal((await get()).status,401);
  sessionCookie=owner;
  const renamed=await signIn('one','new-address@example.com');
  assert.equal((await (await get(org)).json()).workspace.role,'owner');
  sessionCookie=owner;
  assert.equal((await get()).status,401);
  sessionCookie=renamed;
  const account=load('app/api/auth/account/route.ts');
  const patchAccount=payload=>account.PATCH(req('auth/account','PATCH',payload));
  assert.equal((await (await patchAccount({action:'name',name:'Studio Owner'})).json()).name,'Studio Owner');
  assert.equal((await patchAccount({action:'request',email:'wrong@example.com'})).status,400);
  const deletion={action:'request',email:'new-address@example.com'};
  const pending=(await (await patchAccount(deletion)).json()).pending;
  assert.ok(pending.id);
  assert.equal((await patchAccount(deletion)).status,409);
  await signIn('outsider','different@example.com');
  assert.equal((await patchAccount({action:'cancel',id:pending.id})).status,409);
  assert.equal((await (await account.GET()).json()).pending,null);
  sessionCookie=renamed;
  assert.equal((await patchAccount({action:'cancel',id:pending.id})).status,200);
  assert.equal((await (await account.GET()).json()).pending,null);
  const sessions=load('app/api/auth/sessions/route.ts');
  const current=await signIn('one','new-address@example.com');
  assert.equal((await (await sessions.GET()).json()).others,1);
  assert.equal((await sessions.DELETE(req('auth/sessions','DELETE',undefined,{Origin:'https://elsewhere.test'}))).status,403);
  assert.equal((await sessions.DELETE(req('auth/sessions','DELETE'))).status,200);
  assert.equal((await (await sessions.GET()).json()).others,0);
  sessionCookie=renamed;
  assert.equal((await get()).status,401);
  sessionCookie=current;
  assert.equal((await get()).status,200);
  database.exec('UPDATE sessions SET expires_at=0');
  assert.equal((await get()).status,401);
});

test('missing identity settings do not select hosted authentication',async()=>{
  const {settings}=load('features/auth/session.ts');
  try {
    delete env.AUTH_MODE;
    assert.throws(()=>settings());
    env.AUTH_MODE='oidc';
    delete env.OIDC_ISSUER;
    assert.equal((await load('app/api/auth/login/route.ts').GET(req('auth/login'))).status,503);
  } finally {env.AUTH_MODE='sites';}
});

test('identity migration preserves existing organizations, memberships and project baselines',()=>{
  const prior=new DatabaseSync(':memory:');
  try {
    prior.exec(fs.readFileSync('drizzle/0000_secret_marvex.sql','utf8'));
    prior.exec(`INSERT INTO workspaces(id,name,currency,created_at,owner_id) VALUES('w','Pilot','INR','2026-01-01','owner');
      INSERT INTO projects(id,workspace_id,name,client,client_email,scope,budget,rate,due_date,created_at)
      VALUES('p','w','Project','Client','test@example.test','Original terms',150000,2500,'2026-02-01','2026-01-01');
      INSERT INTO members(id,workspace_id,email,role,created_at) VALUES('m','w','test@example.test','viewer','2026-01-01');`);
    prior.exec(fs.readFileSync('drizzle/0001_organization_identity.sql','utf8'));
    assert.equal(prior.prepare("SELECT auth_mode FROM workspaces WHERE id='w'").get().auth_mode,'sites');
    assert.equal(prior.prepare("SELECT principal FROM members WHERE id='m'").get().principal,null);
    assert.equal(prior.prepare("SELECT scope FROM projects WHERE workspace_id='w'").get().scope,'Original terms');
    assert.deepEqual(prior.prepare('PRAGMA foreign_key_check').all(),[]);
  } finally {prior.close();}
});

test('evidence ingestion, human review and immutable amendments',async t=>{
  const saved=user;
  t.after(()=>{user=saved;});
  user={id:'alice',email:'alice@example.com'};
  const docs=load('app/api/documents/route.ts'),baselines=load('app/api/baselines/route.ts');
  const {pdf,docx}=require('./contract-fixtures.cjs');
  const query='?workspace='+wid+'&project='+pid;
  const upload=async(filename,content,extra='')=>docs.POST(new Request('https://scopeledger.test/api/documents'+query+
    '&kind=Agreement'+extra,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-Document-Name':encodeURIComponent(filename),Origin:'https://scopeledger.test'},body:content}));
  const list=async()=> (await baselines.GET(req('baselines'+query))).json();
  const read=async id=>(await docs.GET(req('documents'+query+'&id='+id))).json();
  const save=payload=>baselines.POST(req('baselines'+query,'POST',payload));
  const decide=(id,revision=1,action='publish')=>baselines.PATCH(req('baselines'+query,'PATCH',{id,revision,action,confirmed:true}));
  const retrieval=load('app/api/retrieval/route.ts');
  const verify=(version,ids,scope=query)=>retrieval.POST(req('retrieval'+scope,'POST',{version,ids}));
  const snapshot=async id=>(await baselines.GET(req('baselines'+query+'&id='+id))).json();
  const agreement='Deliver a web shop.\n\nTwo revision rounds.\nExcludes mobile apps.';
  const first=await (await upload('scope.txt',agreement)).json();
  assert.equal(first.status,'ready');
  assert.equal((await (await upload('duplicate.txt',agreement)).json()).id,first.id);
  assert.equal((await list()).sources.length,1);
  const clauses=(await read(first.id)).clauses;
  assert.deepEqual(clauses.map(c=>c.anchor),['Line 1','Line 3','Line 4']);
  assert.equal(clauses[1].suggestion,'Revision limit');
  assert.equal((await list()).effective,null);
  const download=await docs.GET(req('documents'+query+'&id='+first.id+'&download=1'));
  assert.equal(await download.text(),agreement);
  assert.equal((await upload('large.txt',new Uint8Array(524289))).status,413);
  const bad=await (await upload('broken.pdf','not a PDF')).json();
  const remove=file=>docs.DELETE(req('documents'+query,'DELETE',{id:file.id,sha256:file.sha256}));
  assert.equal(bad.status,'quarantined');
  assert.equal((await docs.GET(req('documents'+query+'&id='+bad.id+'&download=1'))).status,409);
  const unused=(await list()).sources.find(s=>s.id===bad.id);
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await remove(unused)).status,403);
  user={id:'alice',email:'alice@example.com'};
  assert.equal((await remove({...unused,sha256:'0'.repeat(64)})).status,409);
  const holds=load('app/api/holds/route.ts');
  const hold=(revision,active)=>holds.PATCH(req('holds'+query,'PATCH',{revision,active,reason:'Fixture case number 42'}));
  assert.equal((await hold(0,true)).status,200);
  assert.equal((await hold(0,true)).status,409);
  assert.equal((await remove(unused)).status,409);
  assert.equal((await (await holds.GET(req('holds'+query))).json()).active,1);
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await hold(1,false)).status,403);
  user={id:'alice',email:'alice@example.com'};
  assert.equal((await hold(1,false)).status,200);
  const retention=load('app/api/retention/route.ts');
  const retain=(days,revision)=>retention.PATCH(req('retention'+query,'PATCH',{days,revision}));
  assert.equal((await retain(30,0)).status,200);
  assert.equal((await remove(unused)).status,409);
  assert.equal((await retain(0,0)).status,409);
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await retain(0,1)).status,403);
  user={id:'alice',email:'alice@example.com'};
  assert.equal((await retain(0,1)).status,200);
  assert.equal((await remove(unused)).status,200);
  assert.equal(database.prepare("SELECT sha256 FROM retired_sources WHERE id=?").get(unused.id).sha256,unused.sha256);
  assert.equal((await remove(unused)).status,409);
  assert.equal(database.prepare('SELECT count(*) n FROM contract_sources WHERE id=?').get(unused.id).n,0);
  assert.equal((await upload('unsupported.exe','invalid')).status,400);
  const tracked=require('fflate').zipSync({'word/document.xml':Buffer.from('<doc><ins>unresolved</ins></doc>')});
  const held=await (await upload('changes.docx',tracked)).json();
  assert.equal(held.status,'quarantined');
  assert.match(held.issue,/tracked changes/);
  const word=await (await upload('example.docx',docx())).json();
  assert.equal(word.status,'ready');
  assert.equal((await read(word.id)).clauses[0].text,'Includes two pages.');
  const pdfResult=await (await upload('example.pdf',pdf())).json();
  assert.equal(pdfResult.status,'ready');
  const pdfClause=(await read(pdfResult.id)).clauses[0];
  assert.match(pdfClause.anchor,/Page 1/);
  assert.equal(pdfClause.text,'Includes five dashboards.');
  const base={source:first.id,parent:null,version:1,revision:0,effective:'2025-01-01',reason:'Approved by both parties.',
    decisions:clauses.map(c=>({category:c.suggestion})),retired:[]};
  assert.equal((await save({...base,source:bad.id})).status,404);
  assert.equal((await save({...base,decisions:[]})).status,400);
  assert.equal((await save({...base,decisions:[{category:'Other',text:'invented'}]})).status,400);
  assert.equal((await save(base)).status,200);
  assert.equal((await remove((await list()).sources.find(s=>s.id===first.id))).status,409);
  let draft=(await list()).versions[0];
  const pinned=id=>baselines.GET(req('baselines'+query+'&context=1&id='+id));
  assert.equal((await pinned(draft.id)).status,404);
  assert.equal((await verify(draft.id,[clauses[0].id])).status,404);
  assert.equal((await list()).effective,null);
  assert.equal((await save({...base,draft:draft.id,revision:1})).status,200);
  assert.equal((await decide(draft.id)).status,409);
  assert.equal((await decide(draft.id,2)).status,200);
  assert.equal((await decide(draft.id,2,'discard')).status,409);
  assert.equal((await save({...base,draft:draft.id,revision:2})).status,409);
  const original=await snapshot(draft.id);
  const created=await changes.POST(req('changes?workspace='+wid,'POST',{...change,project_id:pid}));
  assert.equal(created.status,201);
  const changeId=(await created.json()).id;
  const linked=()=>database.prepare('SELECT baseline_id FROM changes WHERE id=?').get(changeId).baseline_id;
  assert.equal(linked(),draft.id);
  const revised=await (await upload('amended.txt','Three revision rounds.','&predecessor='+first.id)).json();
  assert.equal((await list()).effective,draft.id);
  const amendment={...base,parent:draft.id,version:2,source:revised.id,effective:'2099-01-01',
    decisions:[{category:'Revision limit',replaces:clauses[1].id}]};
  assert.equal((await save({...amendment,retired:[clauses[1].id]})).status,400);
  assert.equal((await save({...amendment,parent:null})).status,409);
  assert.equal((await save(amendment)).status,200);
  const next=(await list()).versions[0];
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await decide(next.id)).status,403);
  user={id:'reviewer',email:'reviewer@example.com'};
  assert.equal((await upload('forbidden.txt','sample')).status,403);
  assert.equal((await decide(next.id)).status,200);
  assert.equal((await list()).effective,draft.id);
  assert.deepEqual(await snapshot(draft.id),original);
  const context=await (await pinned(draft.id)).json();
  assert.equal(context.version,1);
  assert.equal(context.later,1);
  assert.deepEqual(context.terms,original.terms);
  assert.equal(linked(),draft.id);
  assert.equal(database.prepare("SELECT baseline_id FROM changes WHERE id=?").get(cid).baseline_id,null);
  const preview=load('app/api/entitlements/preview/route.ts');
  const previewURL='entitlements/preview'+query+'&change='+changeId;
  const inspect=(patch={},path=previewURL)=>preview.POST(req(path,'POST',{
    mode:'request',demand:4,effective:'2099-02-01T00:00:00.000Z',known:'2099-02-02T00:00:00.000Z',...patch,
  }));
  const writes=()=>database.prepare('SELECT total_changes() AS n').get().n;
  const beforePreview=writes();
  const response=await inspect();
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const result=await response.json();
  assert.equal(result.baseline,draft.id);
  assert.equal(result.result.status,'unknown');
  assert.equal(result.result.excess,null);
  assert.ok(result.clauses.some(r=>r.text==='Two revision rounds.'&&r.anchor===clauses[1].anchor));
  assert.ok(!JSON.stringify(result).includes('Three revision rounds.'));
  assert.deepEqual(await (await inspect()).json(),result);
  const early=await (await inspect({known:'2000-01-01T00:00:00.000Z'})).json();
  assert.equal(early.result.status,'unknown');
  assert.deepEqual(early.clauses,[]);
  assert.equal((await inspect({complete:true})).status,400);
  assert.equal((await inspect({demand:1.5})).status,400);
  const demo={mode:'example',effective:'2026-03-05T00:00:00.000Z',known:'2026-03-10T00:00:00.000Z'};
  for(const mode of ["request","example"])assert.equal((await inspect({mode,history:{events:[]}})).status,400);
  assert.equal((await (await inspect(demo)).json()).result.covered,2);
  for(const id of [wid,pid,changeId]){
    const denied=await inspect(demo,previewURL.replace(id,crypto.randomUUID()));
    assert.equal(denied.status,404);
    assert.doesNotMatch(await denied.text(),/covered|Fictional|rounds/);
  }
  for(const id of ['viewer','editor','bob']){
    user={id,email:id+'@example.com'};
    const denied=await inspect();
    assert.ok([403,404].includes(denied.status));
    assert.doesNotMatch(await denied.text(),/covered|Fictional|rounds/);
  }
  user={id:'alice',email:'alice@example.com'};
  assert.equal((await inspect()).status,200);
  assert.equal(writes(),beforePreview);
  user={id:'reviewer',email:'reviewer@example.com'};
  database.exec('SAVEPOINT revoke_preview');
  try{
    database.prepare('DELETE FROM members WHERE workspace_id=? AND email=?').run(wid,user.email);
    assert.equal((await inspect(demo)).status,404);
  }finally{database.exec('ROLLBACK TO revoke_preview; RELEASE revoke_preview')}
  const terms=(await snapshot(next.id)).terms;
  assert.equal(terms.length,3);
  assert.equal(terms[2].text,'Three revision rounds.');
  assert.equal(terms[2].replaces,clauses[1].id);
  const checked=await (await verify(next.id,[terms[2].id,clauses[0].id])).json();
  assert.deepEqual(checked.items.map(x=>x.text),['Three revision rounds.','Deliver a web shop.']);
  assert.equal(checked.items[1].file.filename,'scope.txt');
  assert.equal((await verify(next.id,[clauses[1].id])).status,409);
  assert.equal((await verify(draft.id,[clauses[1].id])).status,200);
  assert.equal((await verify(next.id,[terms[2].id,terms[2].id])).status,400);
  const setClauses=database.prepare('UPDATE contract_sources SET clauses=? WHERE id=?');
  setClauses.run(JSON.stringify([{...clauses[0],anchor:'Line 23'}]),first.id);
  assert.equal((await verify(next.id,[clauses[0].id])).status,409);
  setClauses.run(JSON.stringify(clauses),first.id);
  const other=database.prepare('SELECT id,workspace_id FROM projects WHERE workspace_id<>?').get(wid);
  const foreign='?workspace='+other.workspace_id+'&project='+other.id;
  user={id:'alice',email:'alice@example.com'};
  assert.equal((await verify(next.id,[terms[2].id],foreign)).status,404);
  assert.equal((await docs.GET(req('documents'+foreign+'&id='+first.id))).status,404);
  assert.equal((await baselines.GET(req('baselines'+foreign+'&id='+next.id))).status,404);
  user={id:'bob',email:'bob@example.com'};
  assert.equal((await docs.GET(req('documents'+query+'&id='+first.id))).status,404);
  assert.equal((await baselines.GET(req('baselines'+query))).status,404);
  assert.equal((await verify(next.id,[terms[2].id])).status,404);
  user=null;
  assert.equal((await verify(next.id,[terms[2].id])).status,401);
});

test('BM25, cosine threshold and rank fusion are deterministic',()=>{
  const {bm25,rankVectors,fuse}=load('features/retrieval/rank.ts');
  const docs=[{id:'b',text:'Two revisions and five layouts'},{id:'a',text:'Five revisions'}];
  assert.equal(bm25(docs,'revisions')[0].id,'a');
  assert.deepEqual(bm25(docs,'the'),[]);
  assert.deepEqual(bm25(docs,'TWO'),bm25(docs,'two two'));
  const semantic=rankVectors(new Map([['b',[[0,1],[1,0]]],['a',[[0,1]]]]),[[1,0]]);
  assert.deepEqual(semantic,[{id:'b',score:1}]);
  const a={id:'a',score:410},b={id:'b',score:1};
  const fused=fuse([a,a,b],[b]);
  assert.equal(fused[0].id,'b');
  assert.equal(fused[0].score,1/62+1/61);
  assert.equal(fused[1].score,1/61);
  assert.deepEqual(fuse([b,a],[a,b]).map(hit=>hit.id),['a','b']);
  assert.deepEqual(fuse([],[]),[]);
});

test('scope reasoning separates coverage, excess, ambiguity and missing evidence',()=>{
  const {decompose,classify,overall}=load('features/analysis/domain.ts');
  const term=(id,text,category)=>({id,text,category});
  const yes=term('one','Deliver a web shop.','Deliverable');
  const no=term('two','Excludes web shop.','Exclusion');
  const cap=term('three','Up to two pages.','Quantity limit');
  assert.deepEqual(decompose('Build a shop and add reports; Enable sign-in.'),['Build a shop','add reports','Enable sign-in.']);
  assert.equal(classify('Build a web shop',[yes]).classification,'in_scope');
  assert.equal(classify('Add a web shop',[no]).classification,'out_of_scope');
  const conflict=classify('Build a web shop',[yes,no]);
  assert.equal(conflict.classification,'ambiguous');
  assert.deepEqual(conflict.conflicting_evidence,['two']);
  assert.equal(classify('Send SMS',[no]).classification,'insufficient_evidence');
  assert.equal(classify('Add a third page',[cap]).classification,'out_of_scope');
  assert.equal(classify('Two pages',[cap]).classification,'in_scope');
  assert.equal(classify('One more page',[cap]).classification,'ambiguous');
  assert.equal(overall(['in_scope','out_of_scope']),'partially_in_scope');
  assert.equal(overall(['in_scope','insufficient_evidence']),'insufficient_evidence');
});

test('analysis uses pinned evidence, preserves human correction and never approves work',async t=>{
  const saved=user;
  t.after(()=>{user=saved;delete env.SCOPE_CLASSIFIER;});
  user={id:'alice',email:'alice@example.com'};
  const api=load('app/api/analyses/route.ts');
  const linked=database.prepare('SELECT * FROM changes WHERE workspace_id=? AND baseline_id IS NOT NULL').get(wid);
  const path='analyses?workspace='+wid+'&project='+pid+'&change=';
  const url=path+linked.id;
  async function queued(status){
    const res=await changes.GET(req('changes?workspace='+wid+'&project='+pid+'&status='+status));
    assert.equal(res.status,200);
    return (await res.json()).items.some(row=>row.id===linked.id);
  }
  assert.equal(await queued('review'),false);
  const post=(payload,target=url)=>api.POST(req(target,'POST',payload));
  const patch=payload=>api.PATCH(req(url,'PATCH',payload));
  const read=async()=> (await api.GET(req(url))).json();
  const payload={items:['Deliver a web shop','Build mobile apps'],mode:'local',sequence:0};
  assert.equal((await post(payload,path+cid)).status,409);
  assert.equal((await post({...payload,mode:'provider'})).status,503);
  assert.equal((await post({...payload,semantic:[[{id:'unknown',score:0.8}],[]]})).status,409);
  const result=await post(payload);
  assert.equal(result.status,201);
  const run=await result.json();
  assert.equal(run.baseline_version_id,linked.baseline_id);
  assert.equal(run.overall_classification,'partially_in_scope');
  assert.equal(run.confidence_score,null);
  assert.equal(run.requires_human_review,true);
  assert.equal(await queued('review'),true);
  assert.equal(run.evidence[0].file.filename,'scope.txt');
  assert.equal((await post(payload)).status,409);
  const review={id:run.analysis_id,action:'correct',labels:['in_scope','ambiguous'],note:'Clarify mobile browser support.'};
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await patch(review)).status,403);
  user={id:'reviewer',email:'reviewer@example.com'};
  assert.equal((await load('app/api/usage/route.ts').GET(req('usage?workspace='+wid))).status,403);
  assert.equal((await patch({...review,action:'confirm'})).status,400);
  assert.equal((await patch(review)).status,201);
  assert.equal((await patch(review)).status,409);
  const {entry}=await read();
  assert.equal(entry.review.overall,'ambiguous');
  assert.equal(await queued('review'),false);
  assert.equal(await queued('clarification'),false);
  assert.deepEqual(entry.result,run);
  assert.deepEqual(database.prepare('SELECT * FROM changes WHERE id=?').get(linked.id),linked);
  assert.ok(database.prepare("SELECT 1 FROM events WHERE entity_id=? AND action='Scope review recorded'").get(linked.id));
  const providerInput={mode:'provider',sequence:1,items:['Deliver a web shop']};
  env.SCOPE_CLASSIFIER={fetch:async()=>Response.json({model:'fixture',results:[{
    classification:'in_scope',support:['unknown'],conflict:[],question:'',missing:''}]})};
  assert.equal((await post(providerInput)).status,503);
  assert.equal((await read()).history.length,1);
  env.SCOPE_CLASSIFIER={fetch:async request=>{
    const {input}=await request.json();
    return Response.json({model:'fixture',results:[{classification:'in_scope',support:[input[0].clauses[0].id],conflict:[],question:'',missing:''}]});
  }};
  assert.equal((await post(providerInput)).status,201);
  assert.equal((await read()).entry.result.model_identifier,'fixture');
  assert.equal(await queued('review'),true);
  const latest=(await read()).entry.result;
  assert.equal((await patch({...review,id:latest.analysis_id,action:'clarify',labels:['ambiguous']})).status,201);
  assert.equal(await queued('review'),false);
  assert.equal(await queued('clarification'),true);
  assert.equal((await patch(review)).status,409);
  const manual=await (await post({...payload,mode:'manual'},path+cid)).json();
  assert.equal((await api.PATCH(req(path+cid,'PATCH',{...review,id:manual.analysis_id,action:'manual'}))).status,201);
  user={id:'bob',email:'bob@example.com'};
  assert.equal((await api.GET(req(url))).status,404);
  assert.equal((await post(payload)).status,404);
  user=null;
  assert.equal((await api.GET(req(url))).status,401);
});

test('organization settings protect currency, invitation history and archive ownership',async()=>{
  const settings=load('app/api/settings/route.ts');
  const invitations=load('app/api/invitations/route.ts');
  const owner={id:'settings-owner',email:'founder@example.com'};
  user=owner;
  const id=(await (await workspace.POST(req('workspace','POST',{name:'North',currency:'USD'}))).json()).id;
  const patch=payload=>settings.PATCH(req('settings','PATCH',{id,...payload}));
  const profile={action:'edit',name:'North Studio',currency:'GBP',brand:'#225533',monogram:'NS',timezone:'Asia/Kolkata',version:0};
  assert.equal((await patch({...profile,timezone:'unavailable'})).status,400);
  assert.equal((await patch(profile)).status,200);
  assert.equal((await patch(profile)).status,409);
  assert.equal((await projects.POST(req('projects?workspace='+id,'POST',project))).status,201);
  assert.equal((await patch({...profile,currency:'EUR',version:1})).status,409);
  const invite=await invitations.POST(req('invitations?workspace='+id,'POST',{email:'team@example.com',role:'editor'}));
  assert.equal(invite.status,201);
  const archive={action:'archive',version:1};
  user={id:'other',email:'other@example.com'};
  assert.equal((await patch(archive)).status,409);
  user=owner;
  assert.equal((await patch(archive)).status,200);
  assert.equal((await workspace.GET(req('workspace?id='+id))).status,404);
  assert.equal(database.prepare('SELECT count(*) n FROM organization_invites WHERE workspace_id=?').get(id).n,0);
  assert.equal((await (await settings.GET()).json())[0].id,id);
  const restore={action:'restore',version:2};
  user={id:'other',email:'other@example.com'};
  assert.equal((await patch(restore)).status,409);
  assert.deepEqual(await (await settings.GET()).json(),[]);
  user=owner;
  assert.equal((await patch(restore)).status,200);
  const result=await (await workspace.GET(req('workspace?id='+id))).json();
  assert.equal(result.workspace.currency,'GBP');
  assert.equal(result.workspace.monogram,'NS');
  assert.equal(result.projects.length,1);
  assert.equal(result.events.filter(row=>row.action==='Organization archived').length,1);
});

test('organization calendar dates can differ at the same instant',()=>{
  const {calendarDay}=load('lib/calendar.ts');
  const instant=new Date('2026-01-01T01:00:00Z');
  assert.equal(calendarDay('America/Los_Angeles',instant),'2025-12-31');
  assert.equal(calendarDay('Asia/Kolkata',instant),'2026-01-01');
});

test('client directory separates organizations and retains contacts across role changes',async()=>{
  const clients=load('app/api/clients/route.ts');
  user={id:'client-manager',email:'manager@example.com'};
  const create=async name=>(await (await workspace.POST(req('workspace','POST',{name,currency:'USD'}))).json()).id;
  const first=await create('One'),second=await create('Two');
  for(const id of [first,first,second]){
    assert.equal((await projects.POST(req('projects?workspace='+id,'POST',project))).status,201);
  }
  const path='clients?workspace='+first;
  const rows=await (await clients.GET(req(path))).json();
  assert.equal(rows.length,1);
  const [{id,projects:count}]=rows;
  assert.equal(count,2);
  const read=async()=> (await clients.GET(req(path+'&id='+id))).json();
  const edit=(payload,target=path)=>clients.PATCH(req(target,'PATCH',{id,...payload}));
  assert.equal((await clients.GET(req('clients?workspace='+second+'&id='+id))).status,404);
  assert.equal((await read()).contacts[0].can_approve,0);
  const person={action:'contact',email:'CEO@example.com',name:'Morgan',role:'CEO',active:true,decision:true,billing:true,approval:true,version:1};
  assert.equal((await edit(person,'clients?workspace='+second)).status,409);
  assert.equal((await edit(person)).status,200);
  assert.equal((await edit(person)).status,409);
  assert.equal((await edit({...person,version:2,email:'second@example.com'})).status,200);
  const result=await read();
  assert.equal(result.contacts.length,3);
  assert.equal(result.contacts.filter(c=>c.billing).length,1);
  assert.equal(result.contacts.filter(c=>c.decision_maker).length,1);
  assert.equal(result.contacts.find(c=>c.email==='ceo@example.com').verified,0);
  assert.equal((await edit({...person,version:3,active:false})).status,200);
  assert.equal((await read()).contacts.find(c=>c.email==='ceo@example.com').can_approve,0);
  await members.POST(req('members?workspace='+first,'POST',{email:'writer@example.com',role:'editor'}));
  user={id:'writer',email:'writer@example.com'};
  assert.equal((await edit({...person,version:4})).status,403);
  assert.equal((await edit({action:'preferences',version:4,notes:'Internal',preferences:'Monthly'})).status,200);
  assert.equal((await read()).notes,'Internal');
});

test('client backfill preserves project snapshots and groups only matching tenant records',()=>{
  const prior=new DatabaseSync(':memory:');
  try{
    for(const file of fs.readdirSync('drizzle').filter(n=>n.endsWith('.sql')&&n<'0006').sort()){
      prior.exec(fs.readFileSync('drizzle/'+file,'utf8'));
    }
    for(const w of ['one','two']){
      prior.prepare("INSERT INTO workspaces(id,owner_id,name,currency,created_at) VALUES(?,'o','Demo','USD','2026')").run(w);
      for(const suffix of ['a','b'])prior.prepare(`INSERT INTO projects(id,workspace_id,name,client,client_email,scope,budget,rate,due_date,created_at)
        VALUES(?,?,'Test','Sample','Team@example.test','Original',100,50,'2027-01-01','2026')`).run(w+suffix,w);
    }
    prior.exec(fs.readFileSync('drizzle/0006_client_directory.sql','utf8'));
    assert.equal(prior.prepare('SELECT count(*) n FROM clients').get().n,2);
    assert.equal(prior.prepare('SELECT count(*) n FROM client_projects').get().n,4);
    assert.equal(prior.prepare("SELECT count(*) n FROM projects WHERE client_email='Team@example.test'").get().n,4);
    assert.deepEqual(prior.prepare("PRAGMA foreign_key_check").all(),[]);
  }finally{prior.close();}
});

test('project lifecycle, stable cursor, assignments and historical pricing',async()=>{
  const founder={id:'planner',email:'planner@example.com'};
  user=founder;
  const org=async name=>(await (await workspace.POST(req('workspace','POST',{name,currency:'GBP'}))).json()).id;
  const id=await org('Planning');
  const other=await org('Other planning');
  const path='projects?workspace='+id;
  const list=async query=>(await projects.GET(req(path+query))).json();
  const editor={email:'assistant@example.com',role:'editor'};
  const member=async key=>{
    await members.POST(req('members?workspace='+key,'POST',editor));
    return database.prepare('SELECT id FROM members WHERE workspace_id=?').get(key).id;
  };
  const local=await member(id),foreign=await member(other);
  const create=async name=>(await (await projects.POST(req(path,'POST',{...project,name}))).json()).id;
  const a=await create('Alpha'),b=await create('Beta');
  database.prepare("UPDATE projects SET created_at='2026-01-01T00:00:00.000Z' WHERE workspace_id=?").run(id);
  const page=await list('&limit=1');
  const more=await list('&limit=1&cursor='+page.next_cursor);
  assert.equal(more.items[0].id,(await list('&sort=oldest&limit=1')).items[0].id);
  assert.deepEqual([more.items[0].id,page.items[0].id].sort(),[a,b].sort());
  assert.equal((await list('&search=alpha')).items.length,1);
  const submit=()=>changes.POST(req('changes?workspace='+id,'POST',{...change,project_id:a}));
  const old=(await (await submit()).json()).id;
  const patch=payload=>projects.PATCH(req(path,'PATCH',{id:a,...payload}));
  const plan={lead:local,team:['owner'],description:'Phase two',milestones:[{title:'Launch',due:'2027-05-01',done:false}]};
  const edit={action:'edit',revision:1,lifecycle:'paused',name:'Alpha revised',rate:8800,plan};
  assert.equal((await patch({...edit,plan:{...plan,lead:foreign}})).status,409);
  assert.equal((await patch({...edit,budget:0})).status,400);
  user={id:'assistant',email:editor.email};
  assert.equal((await patch(edit)).status,200);
  assert.equal((await patch(edit)).status,409);
  const updated=(await list('&status=paused')).items[0];
  assert.deepEqual(updated.plan,plan);
  assert.equal(updated.scope,project.scope);
  assert.equal(updated.budget,project.budget);
  const archive={revision:2,action:'archive'};
  assert.equal((await patch(archive)).status,403);
  user=founder;
  assert.equal((await patch(archive)).status,200);
  assert.equal((await list('&status=archived')).items[0].id,a);
  assert.equal((await list('')).items.length,1);
  assert.equal((await submit()).status,404);
  assert.equal((await patch({revision:3,action:'restore'})).status,200);
  assert.equal((await list('&status=paused')).items[0].revision,4);
  const next=(await (await submit()).json()).id;
  const rate=key=>database.prepare('SELECT rate FROM changes WHERE id=?').get(key).rate;
  assert.equal(rate(old),project.rate);
  assert.equal(rate(next),8800);
  assert.equal(database.prepare("SELECT count(*) n FROM events WHERE entity_id=? AND action='Project updated'").get(a).n,1);
});

test('document service fixtures gate extraction and preserve page-specific OCR provenance',async t=>{
  const original=user;
  user={id:'alice',email:'alice@example.com'};
  t.after(()=>{
    user=original;
    for(const key of ['DOCUMENT_LIMIT_BYTES','DOCUMENT_SCAN_REQUIRED','DOCUMENT_SCANNER','DOCUMENT_OCR'])delete env[key];
  });
  const docs=load('app/api/documents/route.ts');
  const path='documents?workspace='+wid+'&project='+pid;
  const send=(filename,content)=>docs.POST(new Request('https://scopeledger.test/api/'+path+'&kind=Agreement',{
    method:'POST',headers:{'Content-Type':'application/octet-stream','X-Document-Name':filename,Origin:'https://scopeledger.test'},body:content
  }));
  env.DOCUMENT_LIMIT_BYTES='8';
  assert.equal((await send('test.txt','Beyond eight bytes.')).status,413);
  delete env.DOCUMENT_LIMIT_BYTES;
  env.DOCUMENT_SCAN_REQUIRED='true';
  assert.equal((await send('retry.txt','Warranty period is six months.')).status,503);
  const id=database.prepare("SELECT id FROM contract_sources WHERE filename='retry.txt'").get().id;
  const retry=()=>docs.PATCH(req(path,'PATCH',{id}));
  env.DOCUMENT_SCANNER={fetch:async()=>Response.json({clean:true,sha256:'wrong'})};
  assert.equal((await retry()).status,503);
  const service=fields=>({fetch:async request=>Response.json({...fields,sha256:request.headers.get('X-Content-SHA256')})});
  env.DOCUMENT_SCANNER=service({clean:true});
  assert.equal((await (await retry()).json()).status,'ready');
  const read=async key=>(await (await docs.GET(req(path+'&id='+key))).json()).clauses;
  assert.equal((await read(id))[0].suggestion,'Warranty');
  env.DOCUMENT_SCANNER=service({clean:false});
  assert.equal((await (await send('held.txt','Held by scanner fixture')).json()).status,'quarantined');
  env.DOCUMENT_SCANNER=service({clean:true});
  const pdf=require('./contract-fixtures.cjs').pdf();
  const label='Includes five dashboards.';
  pdf.fill(32,pdf.indexOf(label),pdf.indexOf(label)+label.length);
  env.DOCUMENT_OCR=service({pages:[{text:'First',confidence:1},{text:'Extra',confidence:1}]});
  assert.equal((await send('scan.pdf',pdf)).status,503);
  env.DOCUMENT_OCR=service({pages:[{text:'Payment due in 15 days.',confidence:0.78}]});
  const scan=await (await send('scan.pdf',pdf)).json();
  assert.equal(scan.status,'ready');
  const [clause]=await read(scan.id);
  assert.equal(clause.suggestion,'Payment term');
  assert.match(clause.anchor,/OCR page 1 · line 1 · confidence 78%/);
});

test('private object staging, concurrent extraction, inventory and durable cleanup',async t=>{
  const before=user;
  user={id:'alice',email:'alice@example.com'};
  const docs=load('app/api/documents/route.ts');
  const jobs=load('features/contracts/jobs.ts');
  const objects=new Map();
  let puts=0,offline=true,failDelete=true;
  env.DOCUMENT_STORAGE='r2';
  env.DOCUMENT_BACKGROUND='true';
  const messages=[];
  env.DOCUMENT_QUEUE={async send(message){
    messages.push(message);
    if(messages.length===1)throw Error('fixture outage');
  }};
  t.after(()=>{
    user=before;
    for(const key of ['PRIVATE_DOCUMENTS','DOCUMENT_STORAGE','DOCUMENT_BACKGROUND','DOCUMENT_QUEUE'])delete env[key];
  });
  const path='documents?workspace='+wid+'&project='+pid;
  const send=()=>docs.POST(new Request('https://scopeledger.test/api/'+path+'&kind=Agreement',{
    method:'POST',headers:{'Content-Type':'application/octet-stream','X-Document-Name':'private.txt',Origin:'https://scopeledger.test'},body:'Deliver two portals.'
  }));
  assert.equal((await send()).status,503);
  env.PRIVATE_DOCUMENTS={
    async put(key,data){if(offline)throw Error('fixture outage');puts++;objects.set(key,data.slice(0));return {key};},
    async head(key){return objects.has(key)?{key}:null;},
    async get(key){const value=objects.get(key);return value?{size:value.byteLength,arrayBuffer:async()=>value.slice(0)}:null;},
    async list({prefix}){return {truncated:false,objects:[...objects.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))};},
    async delete(key){if(failDelete)throw Error('fixture outage');objects.delete(key);}
  };
  const uploaded=await send();
  assert.equal(uploaded.status,202);
  const {id}=await uploaded.json();
  assert.equal((await (await send()).json()).id,id);
  assert.deepEqual(messages,[{kind:'drain'},{kind:'drain'}]);
  const row=()=>database.prepare('SELECT status,object_key,sha256,length(original) bytes,attempts FROM contract_sources WHERE id=?').get(id);
  assert.equal((await jobs.drain()).failed,1);
  assert.equal(row().attempts,1);
  assert.ok(row().bytes>0);
  assert.equal((await jobs.drain()).selected,0);
  offline=false;
  database.prepare('UPDATE contract_sources SET available_at=0 WHERE id=?').run(id);
  await Promise.all([jobs.drain(),jobs.drain()]);
  assert.equal(puts,1);
  assert.equal(row().bytes,0);
  assert.equal(row().status,'ready');
  assert.equal(database.prepare("SELECT count(*) n FROM events WHERE entity_id=? AND action='Document ready'").get(id).n,1);
  const download=()=>docs.GET(req(path+'&download=1&id='+id));
  assert.equal(await (await download()).text(),'Deliver two portals.');
  const key=row().object_key,bytes=objects.get(key);
  assert.equal(key,'sources/'+wid+'/'+pid+'/'+id);
  objects.set(key,new Uint8Array([1,2,3]).buffer);
  assert.equal((await download()).status,503);
  objects.delete(key);
  objects.set(key+'-extra',bytes);
  objects.set('sources/elsewhere/elsewhere/extra',bytes);
  const inventory=async()=>(await docs.GET(req(path+'&inventory=1'))).json();
  assert.deepEqual((await inventory()).missing,[id]);
  assert.equal((await inventory()).orphaned,1);
  objects.set(key,bytes);
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await docs.GET(req(path+'&inventory=1'))).status,403);
  user={id:'alice',email:'alice@example.com'};
  const removed=await docs.DELETE(req(path,'DELETE',{id,sha256:row().sha256}));
  assert.equal(removed.status,202);
  assert.equal((await inventory()).pending,1);
  assert.equal((await download()).status,404);
  failDelete=false;
  const actualDelete=env.PRIVATE_DOCUMENTS.delete;
  env.PRIVATE_DOCUMENTS.delete=async()=>{};
  await jobs.drain();
  assert.equal((await inventory()).pending,1);
  env.PRIVATE_DOCUMENTS.delete=actualDelete;
  assert.equal((await jobs.drain()).cleanup,1);
  assert.equal((await inventory()).pending,0);
  assert.equal(objects.has(key),false);
  assert.equal(objects.has(key+'-extra'),true);
});

test('amendment differences preserve exact text, compare compatible units and flag possible conflicts',()=>{
  const {conflicts,impact,changedSpan}=load('features/contracts/impact.ts');
  const before={id:'a',category:'Quantity limit',text:'Up to two pages.'};
  const after={id:'b',category:'Quantity limit',text:'Up to three pages.'};
  assert.deepEqual(changedSpan(before.text,after.text),['Up to ','two',' pages.']);
  assert.equal(changedSpan('A  B\nC','A C').join(''),'A  B\nC');
  assert.match(impact(before,after),/2 → 3/);
  assert.doesNotMatch(impact(before,{...after,text:'Up to three images.'}),/→/);
  const fee=text=>({category:'Commercial term',text});
  assert.match(impact(fee('Fee USD 120.25'),fee('Fee USD 150.00')),/\+29.75 USD/);
  assert.doesNotMatch(impact(fee('USD 120'),fee('EUR 150')),/changed by/);
  assert.equal(conflicts([before,after]).length,1);
  assert.equal(conflicts([before,{...after,text:'Up to three images.'}]).length,0);
  assert.equal(conflicts([{category:'Deliverable',text:'Includes hosting.'},{category:'Exclusion',text:'Excludes hosting.'}]).length,1);
});

test('atomic classifier reservations limit duplicate work, cost, users and service failures',async t=>{
  const {reserve,settle,policy}=load('features/analysis/usage.ts');
  const before=user;
  user={id:'quota',email:'quota@example.com'};
  t.after(()=>{
    user=before;
    for(const key of Object.keys(env))if(key.startsWith('CLASSIFIER_'))delete env[key];
  });
  const workspaceId=(await (await workspace.POST(req('workspace','POST',{name:'Metering',currency:'USD'}))).json()).id;
  const usage=load('app/api/usage/route.ts');
  const report=async()=> (await usage.GET(req('usage?workspace='+workspaceId))).json();
  assert.equal((await report()).usage.attempts,0);
  assert.equal((await usage.GET(req('usage?workspace='+wid))).status,404);
  const claim=(id,actor='user')=>reserve(workspaceId,actor,id,1);
  const denied=promise=>assert.rejects(promise,e=>e.status===429);
  assert.equal(policy().CLASSIFIER_HOURLY_LIMIT,30);
  env.CLASSIFIER_BUDGET_MICROS='150';
  assert.equal(policy(),null);
  env.CLASSIFIER_CALL_MICROS='100';
  const pair=await Promise.allSettled([claim('race'),claim('race')]);
  assert.equal(pair.filter(r=>r.status==='fulfilled').length,1);
  const first=pair.find(r=>r.status==='fulfilled').value;
  await denied(claim('other'));
  assert.equal((await report()).usage.allowance,100);
  await env.DB.batch([settle(first.id,'completed','fixture',{cost_micros:50,input_tokens:20,output_tokens:6})]);

  const row=database.prepare('SELECT * FROM inference_usage WHERE id=?').get(first.id);
  assert.equal(row.input_tokens,20);
  assert.equal(row.actual_micros,50);
  const summary=await report();
  assert.equal(summary.usage.reported,50);
  assert.equal(summary.usage.allowance,0);
  assert.equal(summary.usage.inputs,20);
  assert.equal(summary.usage.completed,1);
  assert.equal(summary.limits.CLASSIFIER_BUDGET_MICROS,150);
  assert.doesNotMatch(JSON.stringify(summary),/fixture|quota@example|race/);
  env.CLASSIFIER_USER_LIMIT='1';
  await denied(claim('next'));
  await claim('next','second');
  env.CLASSIFIER_BUDGET_MICROS='10000';
  env.CLASSIFIER_HOURLY_LIMIT='2';
  await denied(claim('third','third'));
  database.prepare('UPDATE inference_usage SET started=0 WHERE workspace_id=?').run(workspaceId);
  env.CLASSIFIER_HOURLY_LIMIT='30';
  env.CLASSIFIER_USER_LIMIT='15';
  for(let i=0;i<3;i++)await env.DB.batch([settle((await claim('fail-'+i)).id,'failed')]);
  await denied(claim('paused'));
  env.CLASSIFIER_OFFLINE='true';
  await assert.rejects(claim('offline'),e=>e.status===503);
});

test('atomic suggestions preserve qualifiers, identify integrations and avoid assuming consumed units',()=>{
  const {decompose,classify,languageHint}=load('features/analysis/domain.ts');
  const request='Can you add Google login, two additional dashboard pages, WhatsApp notifications and complete everything by Friday?';
  const parts=decompose(request);
  assert.deepEqual(parts,['Can you add Google login','two additional dashboard pages','WhatsApp notifications','complete everything by Friday?']);
  assert.deepEqual(classify(parts[0],[]).integrations,['Google login']);
  assert.deepEqual(classify(parts[3],[]).deadlines,['by Friday']);
  assert.equal(languageHint(request),'Likely English');
  const condition='If approved, add login and enable email';
  assert.deepEqual(decompose(condition),[condition]);
  assert.deepEqual(decompose('Do not add login and enable email'),['Do not add login and enable email']);
  const result=classify('Two additional pages',[{id:'cap',text:'Up to five pages',category:'Quantity limit'}]);
  assert.equal(result.additional_quantity,2);
  assert.equal(result.contractual_limits[0].value,5);
  assert.equal(result.classification,'ambiguous');
});

const estimateFixture={
  scenario:'Partially absorbed',discountBps:1000,taxBps:1800,absorbed:500,delayDays:2,schedule:'After signoff',
  lines:[
    {description:'Engineering',pricing:'hourly',minutes:30,price:10001,costRate:3001,expenses:100},
    {description:'Testing',pricing:'fixed',minutes:45,price:4999,costRate:2000,expenses:400},
  ],
};

test('estimate arithmetic rounds half up per line, excludes tax from margin and bounds concessions',()=>{
  const {calculate,parseMoney}=load('features/commercial/pricing.ts');
  const totals=calculate(estimateFixture,30000);
  assert.equal(totals.gross,10000);
  assert.equal(totals.labor,3001);
  assert.equal(totals.expenses,500);
  assert.equal(totals.net,8500);
  assert.equal(totals.unquoted,1500);
  assert.equal(totals.tax,1530);
  assert.equal(totals.total,10030);
  assert.equal(totals.profit,4999);
  assert.equal(totals.marginBps,5881);
  assert.equal(totals.revised,38500);
  const free=calculate({...estimateFixture,scenario:'Goodwill'},0);
  assert.equal(free.marginBps,null);
  assert.equal(free.total,0);
  assert.equal(free.profit,-3501);
  assert.equal(parseMoney('1.05'),105);
  assert.throws(()=>parseMoney('1.005'));
  assert.throws(()=>calculate({...estimateFixture,absorbed:9001},0));
  assert.throws(()=>calculate({...estimateFixture,taxBps:10001},0));
  assert.throws(()=>calculate({...estimateFixture,lines:[]},0));
});

test('estimate snapshots enforce pending state, tenant, pricing authority, role and version',async t=>{
  const before=user;
  t.after(()=>{user=before;});
  user={id:'alice',email:'alice@example.com'};
  const api=load('app/api/estimates/route.ts');
  const create=await changes.POST(req('changes?workspace='+wid,'POST',{...change,project_id:pid}));
  const id=(await create.json()).id;
  const path='estimates?workspace='+wid+'&project='+pid+'&change='+id;
  const post=(body,target=path)=>api.POST(req(target,'POST',body));
  const payload={sequence:0,input:estimateFixture};
  assert.equal((await post({...payload,total:1})).status,400);
  assert.equal((await post(payload,path.replace('change='+id,'change='+cid))).status,409);
  const first=await post(payload);
  assert.equal(first.status,201);
  const saved=await first.json();
  assert.equal(saved.snapshot.totals.total,10030);
  assert.equal(saved.snapshot.totals.budget,project.budget);
  assert.equal((await post(payload)).status,409);
  assert.equal((await post({sequence:1,input:{...estimateFixture,scenario:'Goodwill'}})).status,201);
  const previous=await (await api.GET(req(path+'&id='+saved.id))).json();
  assert.deepEqual(previous.entry.snapshot,saved.snapshot);
  assert.equal(previous.history.length,2);
  assert.equal(previous.history[0].total,0);
  assert.equal(database.prepare("SELECT count(*) n FROM events WHERE entity_id=? AND action='Estimate saved'").get(id).n,2);
  user={id:'reviewer',email:'reviewer@example.com'};
  assert.equal((await api.GET(req(path))).status,403);
  user={id:'bob',email:'bob@example.com'};
  assert.equal((await api.GET(req(path))).status,404);
});

test('ledger separates cash from approvals and preserves reversible invoice history',async t=>{
  const before=user;
  t.after(()=>{user=before});
  user={id:'alice',email:'alice@example.com'};
  const api=load('app/api/ledger/route.ts');
  const {id}=await (await changes.POST(req('changes?workspace='+wid,'POST',{...change,project_id:pid}))).json();
  const path='ledger?workspace='+wid+'&project='+pid+'&change='+id;
  const post=(sequence,kind,fields={})=>api.POST(req(path,'POST',{sequence,entry:{kind,reason:'Receipt reference',...fields}}));
  const issue={due:'2020-01-01'};
  assert.equal((await post(0,'issue',issue)).status,409);
  assert.equal((await changes.PATCH(req('changes?workspace='+wid,'PATCH',{id,version:1,status:'approved',evidence:'Client approved the quoted fee and scope by email.',approver:'client@example.com'}))).status,200);
  const read=async()=> (await api.GET(req(path))).json();
  const {approved,received}= (await read()).summary;
  assert.equal(received,0);
  assert.equal((await post(0,'issue',{...issue,amount:1})).status,400);
  assert.equal((await post(0,'issue',issue)).status,201);
  assert.equal((await read()).summary.overdue,true);
  const race=await Promise.all([post(1,'payment',{amount:500}),post(1,'payment',{amount:500})]);
  assert.deepEqual(race.map(r=>r.status).sort(),[201,409]);
  assert.equal((await post(2,'cancel')).status,409);
  assert.equal((await post(2,'refund',{amount:501})).status,409);
  assert.equal((await post(2,'refund',{amount:100})).status,201);
  assert.equal((await post(3,'reverse',{target:2})).status,409);
  assert.equal((await post(3,'credit',{amount:approved-400})).status,201);
  const {summary,rows}=await read();
  assert.equal(summary.received,400);
  assert.equal(summary.outstanding,0);
  assert.equal(summary.overdue,false);
  const {reconcile}=load('features/commercial/ledger.ts');
  assert.throws(()=>reconcile(rows,approved,'XXX','2026-01-01'));
  assert.equal(reconcile(rows.slice(0,2),approved,summary.currency,'2019-01-01').outstanding,approved-500);
  assert.equal((await post(4,'payment',{amount:1})).status,409);
  assert.equal((await post(4,'reverse',{target:4})).status,201);
  assert.equal((await post(5,'reverse',{target:4})).status,409);
  assert.equal((await post(5,'refund',{amount:400})).status,201);
  assert.equal((await post(6,'cancel')).status,201);
  assert.equal((await post(7,'issue',issue)).status,201);
  assert.equal((await post(8,'reverse',{target:6})).status,409);
  assert.equal((await read()).summary.outstanding,approved);
  const report=load("app/api/portfolio/route.ts");
  const url="portfolio?workspace="+wid;
  const current=await (await report.GET(req(url))).json();
  assert.equal(current.totals.invoiced,approved);
  assert.equal(current.totals.overdue,approved);
  assert.equal(current.projects.find(p=>p.id===pid).overdueInvoices[0].outstanding,approved);
  assert.equal(current.projects.find(p=>p.id===pid).activity.length,8);
  assert.equal(current.totals.received,0);
  assert.equal(current.projects.find(p=>p.id===pid).totals.outstanding,approved);
  assert.equal(JSON.stringify(current).includes("Receipt reference"),false);
  const past=await (await report.GET(req(url+"&through=2019-01-01"))).json();
  assert.equal(past.totals.invoiced,0);
  assert.deepEqual(past.projects.find(p=>p.id===pid).activity,[]);
  assert.equal((await report.GET(req(url+"&through=2999-01-01"))).status,400);
  assert.equal(database.prepare("SELECT count(*) n FROM events WHERE entity_id=? AND action='Ledger entry'").get(id).n,8);
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await report.GET(req(url))).status,403);
  assert.equal((await api.GET(req(path))).status,403);
  user={id:'bob',email:'bob@example.com'};
  assert.equal((await report.GET(req(url))).status,404);
  assert.equal((await api.GET(req(path))).status,404);
});

test('portfolio separates schedule estimates and reconciles local-day cash without mixing currencies',()=>{
  const {portfolio}=load('features/commercial/portfolio.ts');
  const projects=[{id:'p',name:'Example',budget:100,due_date:'2027-01-01'}];
  const changes=['approved','pending','delivered'].map((status,i)=>({id:String(i),project_id:'p',title:status,status,amount:500,delay_days:3}));
  const rows=[{kind:'issue',due:'2025-12-30'},{kind:'payment',amount:300},{kind:'credit',amount:100}].map((entry,i)=>({
    change_id:'0',project_id:'p',currency:'USD',sequence:i+1,created_at:i===2?'2026-01-01T09:00:00Z':'2026-01-01T01:00:00Z',
    entry:JSON.stringify({approved:500,entry:{...entry,reason:'example'}})
  }));
  const report=(date,currency='USD')=>portfolio(projects,changes,rows,currency,'America/Los_Angeles',date,'2026-01-01');
  const current=report('2026-01-01');
  assert.deepEqual(current.projects[0].impacts.map(c=>c.delay_days),[3,3]);
  assert.deepEqual(current.totals,{budget:100,pending:500,approved:1000,delivered:500,uninvoiced:500,invoiced:500,received:300,credited:100,outstanding:100,overdue:100});
  assert.equal(report('2025-12-31').totals.outstanding,200);
  assert.equal(report('2025-12-31').totals.uninvoiced,null);
  assert.throws(()=>report('2026-01-01','EUR'));
});

test('draft revisions require current human review and exclude private pricing and notes',async t=>{
  const before=user;
  t.after(()=>{user=before});
  user={id:'alice',email:'alice@example.com'};
  const {id}=await (await changes.POST(req('changes?workspace='+wid,'POST',{...change,project_id:pid}))).json();
  const query='?workspace='+wid+'&project='+pid+'&change='+id;
  const proposals=load('app/api/proposals/route.ts'),api=load('app/api/analyses/route.ts');
  const estimate=async sequence=>(await (await load('app/api/estimates/route.ts').POST(req('estimates'+query,'POST',{sequence,input:estimateFixture}))).json()).id;
  const details={contact:'agency@example.org',expires:'2099-01-01',references:'Contract 1',exclusions:'Hosting',assumptions:'Access',payment:'Net 30',schedule:'After kickoff',instructions:'Reply to agency'};
  const post=(sequence,estimate,fields=details)=>proposals.POST(req('proposals'+query,'POST',{sequence,estimate,details:fields}));
  assert.equal((await post(0,await estimate(0))).status,409);
  const analyze=async sequence=>(await (await api.POST(req('analyses'+query,'POST',{sequence,items:['Add SMS tracking'],mode:'manual'}))).json()).analysis_id;
  assert.equal((await api.PATCH(req('analyses'+query,'PATCH',{id:await analyze(0),action:'manual',labels:['out_of_scope'],note:'This must stay confidential.'}))).status,201);
  const saved=await estimate(1);
  assert.equal((await post(0,saved,{...details,total:0})).status,400);
  const result=await post(0,saved);
  assert.equal(result.status,201);
  const draft=await result.json();
  assert.equal(draft.total,10030);
  assert.equal(draft.classification,'out_of_scope');
  assert.doesNotMatch(JSON.stringify(draft),/costRate|expenses|profit|margin|labor|confidential|alice@example|budget/);
  assert.equal((await post(0,saved)).status,409);
  assert.equal((await post(1,saved,{...details,payment:'Net 60'})).status,201);
  const url='proposals'+query+'&id='+draft.id;
  assert.deepEqual((await (await proposals.GET(req(url))).json()).entry,draft);
  assert.ok(await analyze(1));
  assert.equal((await post(2,saved)).status,409);
  user={id:'reviewer',email:'reviewer@example.com'};
  assert.equal((await proposals.GET(req(url))).status,403);
  user={id:'bob',email:'bob@example.com'};
  assert.equal((await proposals.GET(req(url))).status,404);
});

for(const [outcome,mode] of [['manual','manual'],['approved','manual'],['rejected','manual'],['approved','local']])test('independent proposal issues and recipient isolation · '+outcome+' via '+mode,async t=>{
  const issuer='https://proposal.test',audience='proposal-test';
  Object.assign(env,{AUTH_MODE:'oidc',OIDC_ISSUER:issuer,OIDC_CLIENT_ID:audience,APP_ORIGIN:'https://scopeledger.test'});
  t.after(()=>{env.AUTH_MODE='sites';sessionCookie='';});
  const {createSession}=load('features/auth/session.ts');
  const login=async(sub,email)=>{
    sessionCookie=(await createSession(issuer,audience,sub,email)).split(';')[0];
    return (await (await load('app/api/auth/account/route.ts').GET()).json()).accountId;
  };
  const email='contact@proposal.test';
  const account=await login('client',email);
  const other=await login('second',email);
  await login('owner','owner@proposal.test');
  const {id:w}=await (await workspace.POST(req('workspace','POST',{name:'Agency',currency:'USD'}))).json();
  const base='?workspace='+w;
  const {id:p}=await (await projects.POST(req('projects'+base,'POST',{...project,client_email:email}))).json();
  const scope=base+'&project='+p;
  const documents=load('app/api/documents/route.ts'),baselines=load('app/api/baselines/route.ts');
  const file=await (await documents.POST(new Request('https://scopeledger.test/api/documents'+scope+'&kind=Agreement',{
    method:'POST',headers:{'Content-Type':'application/octet-stream','X-Document-Name':'terms.txt',Origin:'https://scopeledger.test'},
    body:'Deliver shipment tracking.\nExcludes SMS notifications.'
  }))).json();
  assert.equal(file.status,'ready');
  const {clauses}=await (await documents.GET(req('documents'+scope+'&id='+file.id))).json();
  const draftTerms={source:file.id,parent:null,version:1,revision:0,effective:'2025-01-01',reason:'Reviewed by agency.',
    decisions:clauses.map(c=>({category:c.suggestion})),retired:[]};
  assert.equal((await baselines.POST(req('baselines'+scope,'POST',draftTerms))).status,200);
  const {versions}=await (await baselines.GET(req('baselines'+scope))).json();
  assert.equal((await baselines.PATCH(req('baselines'+scope,'PATCH',{id:versions[0].id,revision:1,action:'publish',confirmed:true}))).status,200);
  const {id:c}=await (await changes.POST(req('changes'+base,'POST',{...change,project_id:p}))).json();
  const query=scope+'&change='+c;
  const post=async(name,data)=>load('app/api/'+name+'/route.ts').POST(req(name+query,'POST',data));
  const payload={sequence:0,items:['Add SMS notifications']};
  if(mode==='manual')assert.equal((await post('analyses',{...payload,mode:'provider'})).status,503);
  const run=await (await post('analyses',{...payload,mode})).json();
  assert.equal(run.baseline_version_id,versions[0].id);
  if(mode==='local'){
    assert.equal(run.overall_classification,'out_of_scope');
    assert.equal(run.evidence[0].file.filename,'terms.txt');
  }
  const reviewed=await load('app/api/analyses/route.ts').PATCH(req('analyses'+query,'PATCH',{id:run.analysis_id,action:mode==='local'?'confirm':'manual',labels:['out_of_scope'],note:'Verified against agreement.'}));
  assert.equal(reviewed.status,201);
  const estimate=(await (await post('estimates',{sequence:0,input:estimateFixture})).json()).id;
  const details={contact:'agency@example.org',expires:'2099-01-01',references:'Contract 1',exclusions:'Hosting',assumptions:'Access',payment:'Net 30',schedule:'After kickoff',instructions:'Reply to agency'};
  const draft=async sequence=>(await (await post('proposals',{sequence,estimate,details})).json()).id;
  const api=load('app/api/proposals/route.ts');
  const patch=data=>api.PATCH(req('proposals'+query,'PATCH',data));
  const first=await draft(0);
  const pipeline=async()=>{
    const report=await load('app/api/portfolio/route.ts').GET(req('portfolio'+base));
    assert.equal(report.status,200);
    return (await report.json()).projects.find(project=>project.id===p);
  };
  assert.equal((await pipeline()).pipeline[0].quote,null);
  const issue={action:'issue',id:first,confirmed:true,email,account};
  assert.equal((await patch(issue)).status,409);
  database.prepare('UPDATE client_contacts SET can_approve=1 WHERE client_id=?').run(p);
  assert.equal((await patch({...issue,confirmed:false})).status,400);
  assert.equal((await patch(issue)).status,200);
  assert.equal((await patch(issue)).status,409);
  const manual=()=>changes.PATCH(req('changes'+base,'PATCH',{id:c,version:1,status:'approved',evidence:'Approved by email before work.',approver:email}));
  assert.equal((await manual()).status,409);
  const second=await draft(1);
  assert.equal((await patch({...issue,id:second,account:other})).status,409);
  assert.equal((await patch({...issue,id:second})).status,200);
  const read=async()=> (await (await api.GET(req('proposals'+query))).json()).issues.map(i=>i.status);
  assert.deepEqual(await read(),['issued','superseded']);
  assert.deepEqual((await pipeline()).pipeline.map(item=>item.quote),[10030]);
  assert.equal((await patch({action:'revoke',id:first})).status,409);
  assert.equal((await patch({action:'revoke',id:second})).status,200);
  assert.deepEqual(await read(),['revoked','superseded']);
  assert.equal((await pipeline()).pipeline[0].quote,null);
  if(outcome==='manual')assert.equal((await manual()).status,200);
  assert.equal(database.prepare("SELECT count(*) n FROM events WHERE entity_id=? AND action='Proposal issued'").get(c).n,2);

  if(outcome==='manual')return;
  const third=await draft(2);
  assert.equal((await patch({...issue,id:third})).status,200);
  const portal=load('app/api/portal/route.ts');
  const inbox=async()=> (await (await portal.GET(req('portal'))).json()).issues.filter(i=>[first,second,third].includes(i.id));
  const get=id=>portal.GET(req('portal?id='+id));
  const send=(id,action,sequence=0,confirmed=true)=>portal.POST(req('portal?id='+id,'POST',{action,sequence,confirmed,message:'Please confirm dates.'}));
  await login('second',email);
  assert.deepEqual(await inbox(),[]);
  assert.equal((await get(third)).status,404);
  assert.equal((await send(third,outcome)).status,404);
  await login('client',email);
  assert.equal((await get(second)).status,404);
  assert.equal((await get(first)).status,200);
  assert.equal((await send(first,outcome)).status,409);
  assert.deepEqual((await inbox()).map(i=>[i.id,i.status]),[[third,'issued'],[first,'superseded']]);
  assert.equal((await get('')).status,400);
  const visible=await (await get(third)).json();
  assert.deepEqual(visible.versions.map(d=>d.version),[3,1]);
  assert.doesNotMatch(JSON.stringify(visible),/costRate|labor|profit|margin|Verified against|owner@proposal/);
  database.prepare("UPDATE proposal_issues SET expires='2001-01-01' WHERE proposal_id=?").run(third);
  assert.equal((await send(third,outcome)).status,409);
  database.prepare("UPDATE proposal_issues SET expires='2099-01-01' WHERE proposal_id=?").run(third);
  assert.equal((await send(third,outcome,0,false)).status,400);
  assert.equal((await send(third,'revision')).status,201);
  assert.equal((await send(third,'clarification',1)).status,201);
  assert.equal((await send(third,'comment',2)).status,201);
  const race=await Promise.all([send(third,outcome,3),send(third,outcome,3)]);
  assert.deepEqual(race.map(r=>r.status).sort(),[201,409]);
  assert.equal((await send(third,outcome,4)).status,409);
  const result=await (await get(third)).json();
  assert.equal(result.issue.status,outcome);
  assert.equal((await inbox())[0].status,outcome);
  assert.equal(result.responses.length,4);
  assert.equal(database.prepare("SELECT count(*) n FROM events WHERE entity_id=? AND action=?").get(c,'Client '+outcome).n,1);
  await login('owner','owner@proposal.test');
  assert.deepEqual((await pipeline()).pipeline,[]);
  assert.equal((await pipeline()).turnaround.length,outcome==='approved'?1:0);
  const guide=await (await load('app/api/onboarding/route.ts').GET(req('onboarding'+base))).json();
  assert.equal(guide.portal,true);
  for(const key of ['review','estimate','proposal','issued','opened','decision'])assert.equal(guide.steps[key],1,key);
  if(outcome==='approved'){
    const ledger=await load('app/api/ledger/route.ts').GET(req('ledger'+query));
    assert.equal((await ledger.json()).summary.approved,10030);
  }
  database.prepare('UPDATE client_contacts SET active=0 WHERE client_id=?').run(p);
  await login('client',email);
  assert.deepEqual(await inbox(),[]);
  assert.equal((await get(third)).status,404);
});

test('notification scheduling, inbox isolation, safe previews and retry leases',async t=>{
  const before=user;
  t.after(()=>{user=before;delete env.NOTICE_MODE;delete env.NOTICE_SERVICE;});
  user={id:'alice',email:'alice@example.com'};
  const api=load('app/api/notifications/route.ts');
  const {processQueue}=load('features/notifications/jobs.ts');
  const {schedule}=load('features/notifications/reminders.ts');
  const url='notifications?workspace='+wid;
  const inbox=async()=> (await api.GET(req(url))).json();
  const patch=v=>api.PATCH(req(url,'PATCH',v));
  const now=Date.now();
  assert.ok(await schedule(now)>0);
  assert.equal(await schedule(now),0);
  assert.ok(database.prepare("SELECT id FROM notifications WHERE workspace_id=? AND topic='Payment overdue'").get(wid));
  const initial=await inbox();
  assert.ok(initial.counts.unread>0);
  const id=initial.entries[0].id;
  assert.equal((await patch({action:'read',id,read:true})).status,200);
  assert.equal((await inbox()).counts.unread,initial.counts.unread-1);
  assert.equal((await patch({action:'read',id,read:false})).status,200);
  assert.equal((await inbox()).counts.unread,initial.counts.unread);
  assert.equal((await patch({action:'preferences',email:true,reminders:false})).status,403);
  assert.equal((await patch({action:'preferences',email:false,reminders:false})).status,200);
  assert.equal((await inbox()).preferences.reminders,0);
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await api.GET(req(url))).status,403);
  user={id:'bob',email:'bob@example.com'};
  assert.equal((await api.GET(req(url))).status,404);
  while((await processQueue(now)).processed>0){}
  const org=database.prepare("SELECT id FROM workspaces WHERE auth_mode='oidc' AND archived_at IS NULL AND demo=0 AND name='Agency' LIMIT 1").get().id;
  database.prepare("INSERT INTO notification_preferences(workspace_id,email) VALUES(?,1)").run(org);
  const add=id=>database.prepare("INSERT INTO events(id,workspace_id,entity_id,action,actor,detail,created_at) VALUES(?,?,?,'Change requested','fixture','PRIVATE MESSAGE',?)").run(id,org,id,new Date(now).toISOString());
  const calls=[];
  env.NOTICE_SERVICE={fetch:async request=>{
    calls.push({key:request.headers.get('Idempotency-Key'),content:await request.text()});
    return new Response(null,{status:calls.length===2?202:503});
  }};
  env.NOTICE_MODE='preview';
  add('preview');
  await processQueue(now);
  const state=id=>database.prepare('SELECT state,attempts,failures FROM notifications WHERE id=?').get('event:'+id);
  assert.equal(state('preview').state,'preview');
  assert.equal(calls.length,0);
  env.NOTICE_MODE='live';
  add('retry');
  await Promise.all([processQueue(now),processQueue(now)]);
  assert.equal(calls.length,1);
  assert.equal(state('retry').state,'retry');
  await processQueue(now+100);
  assert.equal(calls.length,1);
  await processQueue(now+120000);
  assert.equal(calls.length,2);
  assert.deepEqual(calls[0],calls[1]);
  assert.doesNotMatch(calls[0].content,/PRIVATE MESSAGE/);
  assert.equal(state('retry').state,'accepted');
  assert.equal(JSON.parse(state('retry').failures).length,1);
  add('dead');
  for(let i=0;i<6;i++)await processQueue(now+i*3600000);
  assert.equal(state('dead').state,'failed');
  assert.equal(state('dead').attempts,5);
});

test('evidence filters, paged exports and owner project snapshots stay scoped',async t=>{
  const before=user;
  t.after(()=>{user=before;});
  user={id:'alice',email:'alice@example.com'};
  const api=load('app/api/evidence/route.ts');
  const events=load('app/api/events/route.ts');
  const get=(format,query='')=>api.GET(req('evidence?workspace='+wid+'&format='+format+query));
  const read=query=>events.GET(req('events?workspace='+wid+query));
  const query='&project='+pid+'&category=projects&search=created&actor=alice%40example.com';
  const filtered=(await (await read(query)).json()).items;
  assert.equal(filtered.length,1);
  assert.equal(filtered[0].entity_id,pid);
  assert.deepEqual(await (await get('json',query)).json(),filtered);
  assert.equal((await (await get('summary',query)).json()).actions[0].total,1);
  assert.match(await (await get('csv',query)).text(),/Project created/);
  assert.equal((await read('&category=constructor')).status,400);
  assert.equal((await read('&from=2028-01-01&to=2027-01-01')).status,400);
  assert.equal((await (await read(query+'&to=2000-01-01')).json()).items.length,0);
  const history=await (await get('json','&entity=fixture')).json();
  assert.ok(history.length>=505);
  assert.equal(new Set(history.map(r=>r.id)).size,history.length);
  const bundle=await (await get('bundle','&project='+pid)).json();
  assert.equal(bundle.project[0].id,pid);
  assert.ok(bundle.requests.some(r=>r.id===cid));
  assert.ok(bundle.estimates.length&&bundle.ledger.length&&bundle.proposals.length);
  assert.ok(bundle.sources.every(r=>!('original' in r)&&!('object_key' in r)));
  assert.equal((await get('bundle','&project=missing')).status,404);
  assert.equal((await get('bundle',query)).status,400);
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await get('bundle','&project='+pid)).status,403);
  user={id:'bob',email:'bob@example.com'};
  assert.equal((await get('json')).status,404);
});

test('personal data stays account-scoped and confirmed closure severs sessions and login identity',async t=>{
  const issuer='https://privacy.test',audience='privacy';
  Object.assign(env,{AUTH_MODE:'oidc',OIDC_ISSUER:issuer,OIDC_CLIENT_ID:audience,APP_ORIGIN:'https://scopeledger.test'});
  t.after(()=>{env.AUTH_MODE='sites';sessionCookie='';});
  const {createSession}=load('features/auth/session.ts');
  const account=load('app/api/auth/account/route.ts');
  const privacy=load('app/api/auth/privacy/route.ts');
  const email='person@example.test';
  async function login(subject){
    sessionCookie=(await createSession(issuer,audience,subject,email)).split(';')[0];
    return (await (await account.GET()).json()).accountId;
  }
  const patch=data=>account.PATCH(req('auth/account','PATCH',data));
  const close=(requestId,confirm='DELETE')=>privacy.DELETE(req('auth/privacy','DELETE',{requestId,confirm,email}));
  const id=await login('personal');
  const original=sessionCookie;
  await patch({action:'name',name:'Private Person'});
  const {pending}=await (await patch({action:'request',email})).json();
  const download=await privacy.GET(req('auth/privacy?download=1'));
  assert.match(download.headers.get('content-disposition'),/personal.json/);
  const data=await download.json();
  assert.equal(data.profile.id,id);
  assert.equal(data.profile.display_name,'Private Person');
  assert.ok(data.history.some(row=>row.action==='Profile updated'));
  assert.doesNotMatch(JSON.stringify(data),/digest|issuer|subject|__Host-|audience/);
  await login('other');
  assert.equal((await close(pending.id)).status,409);
  assert.equal((await (await privacy.GET(req('auth/privacy'))).json()).deletionRequests.length,0);
  const {pending:blocked}=await (await patch({action:'request',email})).json();
  await workspace.POST(req('workspace','POST',{name:'Retained agency',currency:'USD'}));
  assert.equal((await close(blocked.id)).status,409);
  sessionCookie=original;
  assert.equal((await close(pending.id,'NO')).status,400);
  database.prepare('UPDATE sessions SET expires_at=? WHERE user_id=?').run(Date.now()+3600000,id);
  assert.equal((await close(pending.id)).status,409);
  await login('personal');
  const result=await close(pending.id);
  assert.equal(result.status,200);
  assert.equal((await result.json()).verified,true);
  assert.equal((await account.GET()).status,401);
  sessionCookie=original;
  assert.equal((await account.GET()).status,401);
  assert.equal(database.prepare('SELECT count(*) n FROM sessions WHERE user_id=?').get(id).n,0);
  assert.notEqual(await login('personal'),id);
  assert.doesNotMatch(JSON.stringify(await (await privacy.GET(req('auth/privacy'))).json()),/Private Person/);
});

test('organization closure requires ownership, archive, exact confirmation and no dependent records',async t=>{
  const before=user;
  t.after(()=>{user=before;});
  const owner={id:'archive-owner',email:'closure@example.test'};
  user=owner;
  const settings=load('app/api/settings/route.ts');
  const name='Empty agency';
  const create=async()=> (await (await workspace.POST(req('workspace','POST',{name,currency:'USD'}))).json()).id;
  const id=await create();
  const change=(id,action,version)=>settings.PATCH(req('settings','PATCH',{action,id,version}));
  const close=(overrides={})=>settings.DELETE(req('settings','DELETE',{id,name,version:1,confirm:'DELETE',...overrides}));
  assert.equal((await close({version:0})).status,409);
  assert.equal((await change(id,'archive',0)).status,200);
  assert.equal((await close({name:'Different'})).status,409);
  assert.equal((await close({confirm:'no'})).status,400);
  user={id:'other',email:'other@example.test'};
  assert.equal((await close()).status,409);
  user=owner;
  assert.equal((await close()).status,200);
  assert.equal((await close()).status,409);
  assert.equal((await change(id,'restore',2)).status,409);
  assert.equal((await (await settings.GET()).json()).length,0);
  assert.equal(database.prepare("SELECT count(*) n FROM events WHERE workspace_id=? AND action='Privacy organization closed'").get(id).n,1);
  const populated=await create();
  assert.equal((await projects.POST(req('projects?workspace='+populated,'POST',project))).status,201);
  assert.equal((await change(populated,'archive',0)).status,200);
  assert.equal((await close({id:populated})).status,409);
  assert.equal((await change(populated,'restore',1)).status,200);
});


test('pipeline respects issue calendar, zero quotes, reviews and archived projects',()=>{
  const {portfolio}=load('features/commercial/portfolio.ts');
  const p={id:'p',name:'Pilot',budget:0};
  const run=(extras={},project=p)=>portfolio([project],[{id:'r',project_id:'p',status:'pending',amount:750,
    analysis:'a',decision:'clarify',classification:'ambiguous',created_at:'2026-02-01T03:00:00Z',
    issued_at:'2026-01-31T00:00:00Z',expires:'2026-01-31',zone:'America/Los_Angeles',quoteCurrency:'USD',quote:0,...extras}],
    [],'USD','UTC','2026-01-01','2026-02-01',[{project_id:'p',action:'correct',created_at:'2026-01-30T01:00:00Z'}],
    new Date('2026-02-01T04:00:00Z')).projects[0];
  const row=run().pipeline[0];
  assert.equal(row.quote,0);
  assert.equal(row.expiring,true);
  assert.equal(row.clarify,true);
  assert.equal(row.review,false);
  assert.equal(row.ambiguous,true);
  assert.equal(run({decision:null}).pipeline[0].review,true);
  assert.equal(run({zone:'UTC'}).pipeline[0].quote,null);
  assert.equal(run({expires:'2026-02-07'}).pipeline[0].expiring,false);
  assert.deepEqual(run({}, {...p,archived_at:'2026-02-01'}).pipeline,[]);
  assert.deepEqual(run().trends['2026-01'],{reviews:1,requests:0,corrections:1});
  assert.equal(run().trends['2026-02'].requests,1);
  assert.throws(()=>run({quoteCurrency:'EUR'}));
});

test('owner guide resumes persisted milestones and fresh demos leave prior work intact',async t=>{
  const previous=user;
  t.after(()=>{user=previous;});
  user={id:'guide-owner',email:'guide@example.test'};
  const guide=load('app/api/onboarding/route.ts');
  const read=id=>guide.GET(req('onboarding?workspace='+id));
  const create=async demo=>(await (await workspace.POST(req('workspace','POST',{name:demo?'Fictional':'New agency',currency:'INR',demo}))).json()).id;
  const live=await create(false);
  const initial=await (await read(live)).json();
  assert.equal(initial.portal,false);
  assert.deepEqual(Object.keys(initial.steps).filter(k=>initial.steps[k]),['organization']);
  const one=await create(true);
  const sample=await (await read(one)).json();
  assert.deepEqual(Object.keys(sample.steps).filter(k=>sample.steps[k]),['organization','client','project','delivery']);
  assert.equal(sample.steps.decision,0);
  const before=await (await workspace.GET(req('workspace?id='+one))).json();
  const two=await create(true);
  const after=await (await workspace.GET(req('workspace?id='+two))).json();
  assert.equal(after.workspace.demo,1);
  assert.equal(after.projects.length,3);
  assert.equal(after.changes.length,5);
  assert.equal(after.projects.some(p=>before.projects.some(old=>old.id===p.id)),false);
  const retained=await (await workspace.GET(req('workspace?id='+one))).json();
  assert.equal(retained.workspaces.length,before.workspaces.length+1);
  assert.deepEqual(retained,{...before,workspaces:retained.workspaces});
  assert.deepEqual(await (await read(live)).json(),initial);
  assert.equal((await projects.POST(req('projects?workspace='+live,'POST',project))).status,201);
  assert.equal((await (await read(live)).json()).steps.client,1);
  user={id:'editor',email:'editor@example.com'};
  assert.equal((await read(wid)).status,403);
  assert.equal((await read(one)).status,404);
  user=null;
  assert.equal((await read(two)).status,401);
});

test('bounded JSON accepts split Unicode and stops reading at the character limit',async()=>{
  const {body}=load('lib/server.ts');
  const encode=text=>new TextEncoder().encode(text);
  const input=(stream,headers={})=>new Request('https://scopeledger.test/api/fixture',{
    method:'POST',body:stream,duplex:'half',headers:{Origin:'https://scopeledger.test','Content-Type':'application/json; charset=utf-8',...headers}
  });
  const text='界'.repeat(29998);
  const bytes=encode(JSON.stringify(text));
  const split=new ReadableStream({start(c){c.enqueue(bytes.slice(0,2));c.enqueue(bytes.slice(2));c.close();}});
  assert.equal(await body(input(split)),text);
  let stopped=false;
  const large=new ReadableStream({pull(c){c.enqueue(encode('x'.repeat(8192)));},cancel(){stopped=true;}});
  await assert.rejects(body(input(large)),e=>e.status===413);
  assert.equal(stopped,true);
  await assert.rejects(body(input('{}',{'Content-Length':'90001'})),e=>e.status===413);
  await assert.rejects(body(input(Uint8Array.of(34,255,34))),e=>e.status===400);
  await assert.rejects(body(input('{}',{'Content-Type':'text/plain'})),e=>e.status===415);
});

test('application header policy and private JSON defaults',async()=>{
  const config=load('next.config.ts').default;
  const [rule,portal,api]=await config.headers();
  assert.equal(rule.source,"/");
  assert.equal(portal.source,"/portal");
  assert.deepEqual(portal.headers,rule.headers);
  assert.equal(api.headers.some(h=>h.key==="Content-Security-Policy"),false);
  const headers=new Headers(rule.headers.map(({key,value})=>[key,value]));
  assert.equal(headers.get('Referrer-Policy'),'no-referrer');
  assert.equal(headers.get('X-Content-Type-Options'),'nosniff');
  assert.match(headers.get('Permissions-Policy'),/camera=\(\)/);
  assert.match(headers.get('Content-Security-Policy'),/object-src 'none'/);
  const {json}=load('lib/server.ts');
  assert.equal(json({}).headers.get('Cache-Control'),'no-store');
});

test('health and readiness return only service status and respect required bindings',async t=>{
  const health=load('app/api/health/route.ts'),ready=load('app/api/ready/route.ts');
  const db=env.DB;
  t.after(()=>{env.DB=db;delete env.DOCUMENT_STORAGE;});
  assert.deepEqual(await (await ready.GET()).json(),{status:'ready'});
  env.DOCUMENT_STORAGE='r2';
  assert.equal((await ready.GET()).status,503);
  delete env.DOCUMENT_STORAGE;
  env.DB=undefined;
  assert.deepEqual(await (await health.GET()).json(),{status:'ok'});
  const res=await ready.GET();
  assert.equal(res.status,503);
  assert.deepEqual(await res.json(),{status:'unavailable'});
});

test("readiness rejects invalid policy and missing scanner without invoking external services",async t=>{
  const ready=load("app/api/ready/route.ts");
  const keys=["DOCUMENT_SCAN_REQUIRED","DOCUMENT_SCANNER","DOCUMENT_STORAGE","DOCUMENT_BACKGROUND","DOCUMENT_QUEUE"];
  t.after(()=>{for(const key of keys)delete env[key];});
  for(const settings of [{DOCUMENT_STORAGE:"unknown"},{DOCUMENT_BACKGROUND:"yes"},
    {DOCUMENT_SCAN_REQUIRED:"true"},{DOCUMENT_SCAN_REQUIRED:"invalid"},
    {DOCUMENT_BACKGROUND:"true",DOCUMENT_QUEUE:{}}]){
    Object.assign(env,settings);
    const res=await ready.GET();
    assert.equal(res.status,503);
    assert.deepEqual(await res.json(),{status:"unavailable"});
    for(const key of keys)delete env[key];
  }
  env.DOCUMENT_SCAN_REQUIRED="true";
  env.DOCUMENT_SCANNER={fetch(){throw Error("Unexpected outbound call")}};
  assert.equal((await ready.GET()).status,200);
});
