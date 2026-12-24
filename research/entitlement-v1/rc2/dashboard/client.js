const root=document.querySelector('#workspace'), select=document.querySelector('#choice');
let page='Review',selected='a';
const add=(parent,tag,text='',cls='')=>{
  const n=document.createElement(tag);
  n.textContent=text;
  n.className=cls;
  parent.append(n);
  return n;
};
function button(parent,title,click,cls=''){
  const n=add(parent,'button',title,cls);
  n.onclick=click;
  return n;
}
const title=s=>s[0].toUpperCase()+s.slice(1);
const date=s=>s.slice(0,10)+' · '+s.slice(11,16)+' UTC';
const status={review:'Ready for review',clarify:'Clarification required',refuse:'Controlling prohibition'};
function choose(key){
  select.value=key;
  selected='a';
  page='Review';
  render();
  select.focus();
}
function source(panel,c,ref){
  const s=c.sources.find(s=>s.id===ref.sourceId && s.revision===ref.revision);
  const bytes=new TextEncoder().encode(s.text);
  const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
  const box=add(panel,'div','','note');
  add(box,'small',s.id+' · '+s.revision+' · bytes ['+ref.startByte+', '+ref.endByte+')');
  const text=add(box,'div',decode(bytes.slice(0,ref.startByte)));
  add(text,'mark',decode(bytes.slice(ref.startByte,ref.endByte)));
  text.append(decode(bytes.slice(ref.endByte)));
  box.tabIndex=-1;
  box.focus();
}
function proof(panel,c){
  panel.replaceChildren();
  const f=c.decision.findings.find(f=>f.event===selected);
  const e=c.events.find(e=>e.id===selected);
  add(panel,'h2','Authority & evidence');
  if(!f || !e){add(panel,'p','Resolve the snapshot issue before inspecting events.');return;}
  add(panel,'p',title(e.action)+' · Event '+e.id+' · Actor '+e.actor+(e.target?' · Target '+e.target:''));
  add(panel,'span',title(f.verdict)+' · '+f.reason.toLowerCase().replaceAll('_',' '),'tag'+(f.verdict==='permitted'?'':' bad'));
  const links=c.mandates.filter(m=>m.action===e.action).sort((a,b)=>Number(!!a.parent)-Number(!!b.parent));
  add(panel,'p','Recorded paths for this action');
  for(const m of links){
    const n=add(panel,'div','','path');
    add(n,'b',m.issuer);
    add(n,'span',m.effect==='deny'?'prohibits →':m.parent?'delegates →':'grants →');
    add(n,'b',m.actor);
    add(n,'span',m.id);
  }
  if(!links.length) add(panel,'p','No matching mandate in the visible snapshot.','note');
  if(c.rules.length) add(panel,'p','Visible clauses · '+c.rules.join(', '));
  if(c.conflicts.length) add(panel,'p','Opposing language · '+c.conflicts.join(', '),'note');
  const viewer=document.createElement('div');
  for(const [label,refs] of [['Supporting record',f.supporting],['Adverse record',f.opposing]]){
    if(!refs.length) continue;
    add(panel,'h3',label);
    for(const ref of refs){
      const n=button(panel,ref.quote,()=>{viewer.replaceChildren();source(viewer,c,ref);},'quote');
      add(n,'small',ref.sourceId+' · '+ref.revision+' · Inspect excerpt ↗');
    }
  }
  panel.append(viewer);
}
function review(c){
  const r=c.decision;
  const summary=add(root,'section','','summary'+(r.amounts?'':' hold'));
  summary.setAttribute('aria-live','polite');
  const left=add(summary,'div');
  add(left,'small',c.name.toUpperCase());
  add(left,'h2',status[r.outcome]);
  add(left,'p',r.question||'No quantity is reserved by this review.');
  if(r.amounts){
    const metrics=add(summary,'div','','metric');
    for(const [k,v] of [['Available',r.amounts.available],['Covered',r.amounts.covered],['For review',r.amounts.excessForReview]]){
      const n=add(metrics,'div');
      add(n,'b',String(v));
      add(n,'p',k);
    }
  }
  const grid=add(root,'div','','grid');
  const timeline=add(grid,'section'), panel=add(grid,'section');
  add(timeline,'h2','Entitlement timeline');
  if(!r.visibleDigest){add(timeline,'p','Snapshot unavailable · '+r.reason);proof(panel,c);return;}
  add(timeline,'p','Effective through '+date(r.T));
  add(timeline,'p','Known by '+date(r.K));
  const plot=add(timeline,'div','','plot');
  const controls=[];
  const activate=key=>{
    selected=key;
    for(const n of controls) n.setAttribute('aria-pressed',String(n.dataset.id===key));
    proof(panel,c);
  };
  if(r.amounts){
    const head=add(timeline,'div','','event head');
    for(const label of ['Event','Held','Used','Available']) add(head,'span',label);
  }
  for(const e of c.events){
    const n=button(timeline,'',()=>activate(e.id),'event');
    controls.push(n);n.dataset.id=e.id;
    const col=add(n,'span',title(e.action));
    add(col,'em',e.effectiveAt.slice(0,10)+' · '+e.id);
    if(r.amounts){
      const s=r.steps.find(s=>s.event===e.id);
      for(const k of ['held','consumed','available']) add(n,'span',String(s[k]));
      const bar=button(plot,String(s.available),()=>activate(e.id));
      bar.style.setProperty('--h',70*s.available/Math.max(1,s.granted)+'%');
      bar.setAttribute('aria-label',e.id+' · '+s.available+' available');
      controls.push(bar);bar.dataset.id=e.id;
    }else add(n,'span',title(r.findings.find(f=>f.event===e.id).verdict),'result');
  }
  activate(selected);
  const details=add(timeline,'details');
  add(details,'summary','Snapshot fingerprint');
  add(details,'code',r.visibleDigest);
}
function history(){
  const panel=add(root,'section');
  add(panel,'h2','What changed with later knowledge?');
  add(panel,'p','Both snapshots use March 20 at noon UTC as the effective cutoff. Each has a separate inventory review.');
  const grid=add(panel,'div','','grid');
  for(const key of ['late','recheck']){
    const r=catalog[key].decision;
    const n=add(grid,'section');
    add(n,'small',date(r.K));
    add(n,'h2',status[r.outcome]);
    add(n,'p',r.question||r.amounts.covered+' covered · '+r.amounts.excessForReview+' for review');
    button(n,'Open snapshot',()=>choose(key));
  }
  const after=catalog.recheck.decision.findings;
  for(const f of catalog.late.decision.findings){
    const revised=after.find(x=>x.event===f.event);
    if(f.verdict!==revised.verdict) add(panel,'p','Event '+f.event+' · '+f.verdict+' → '+revised.verdict,'note');
  }
}
function browse(c,all){
  const panel=add(root,'section');
  add(panel,'h2',all?'Scenario library':'Visible source documents');
  add(panel,'p',all?'Choose an example to open the corresponding decision.':'Filter the selected scenario by source ID or exact text.');
  const query=add(panel,'input');
  query.type='search';
  query.placeholder=all?'Find a scenario':'Find a source';
  query.setAttribute('aria-label',query.placeholder);
  const viewer=add(panel,'div'), list=add(panel,'div','','list');
  function fill(){
    list.replaceChildren();viewer.replaceChildren();
    for(const row of all?Object.values(catalog):c.sources){
      const value=all?row.name:row.text;
      if(!(row.id+' '+value).toLowerCase().includes(query.value.toLowerCase()))continue;
      const n=button(list,all?value:row.id,()=>{
        if(all) return choose(row.id);
        viewer.replaceChildren();
        source(viewer,c,{sourceId:row.id,revision:row.revision,startByte:0,endByte:new TextEncoder().encode(value).length});
      });
      if(all) add(n,'span',status[row.decision.outcome],'tag'+(row.decision.amounts?'':' bad'));
      else add(n,'p',value);
    }
    if(!list.children.length)add(list,'p','No matching items in this view.');
  }
  query.oninput=fill;fill();
}
function render(){
  root.replaceChildren();
  for(const n of document.querySelectorAll('nav button')){
    if(n.dataset.page===page)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');
  }
  const c=catalog[select.value];
  if(page==='Review')review(c);
  else if(page==='History')history();
  else browse(c,page==='Scenarios');
}
for(const c of Object.values(catalog)) add(select,'option',c.name).value=c.id;
select.onchange=()=>choose(select.value);
for(const n of document.querySelectorAll('nav button')) n.onclick=()=>{page=n.dataset.page;render();};
render();
