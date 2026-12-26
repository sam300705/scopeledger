const root=document.querySelector('#root'),choice=document.querySelector('#choice');
const tabs=[...document.querySelectorAll('nav button')];
function add(box,tag,text='',cls=''){
 const n=document.createElement(tag);
 n.className=cls;n.textContent=text;box.append(n);return n;
}
function button(box,label,fn,cls='tile'){
 const n=add(box,'button',label,cls);n.onclick=fn;return n;
}
function download(m){
 const url=URL.createObjectURL(new Blob([JSON.stringify(m.bundle,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='snapshot-hashes.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function decision(m){
 const {ledger:l,decision:d,plan}=m;
 const hero=add(root,'div','',l?'hero':'hero hold');
 add(hero,'small','EFFECTIVE 20 MAR 2026 · KNOWN '+m.K.slice(0,10)+' UTC');
 add(hero,'h2',l?'Ready for review':'Clarification required');
 if(!l)add(hero,'p',d.question);
 else{
  const line=add(hero,'div','','line');
  for(const [label,key] of [['Granted','G'],['Held','H'],['Used','C'],['Available','A']]){
   const stat=add(line,'div','','stat');add(stat,'strong',l.totals[key]);add(stat,'small',label);
  }
 }
 const grid=add(root,'div','','grid'),left=add(grid,'section'),right=add(grid,'section');
 add(left,'h2','Authority trail');
 add(left,'p','Select a passage to inspect the original evidence.');
 for(const edge of plan.edges)add(left,'div',edge.from+' supplements '+edge.to,'note');
 for(const f of d.findings){
   add(left,'h3','Event '+f.event+' · '+f.verdict);
   for(const [type,refs] of [['Supporting',f.supporting],['Opposing',f.opposing]])
    for(const r of refs){
      const b=button(left,r.quote,()=>render(1,r));
      add(b,'small',type+' · '+r.sourceId+' ↗');
    }
 }
 if(l){
  add(right,'h2','Lot allocation');
  for(const lot of l.buckets){
   add(right,'p','Grant '+lot.id+' · '+lot.original+' rounds');
   const bar=add(right,'div','','track');
   for(const [k,color] of [['A','#287963'],['H','#ecb35e'],['C','#5f7795'],['X','#9e9e9e']]){
    const seg=add(bar,'div');seg.style.background=color;seg.style.width=100*lot[k]/lot.original+'%';
   }
   add(right,'p',lot.A+' available · '+lot.H+' held · '+lot.C+' used · '+lot.X+' expired');
  }
  for(const step of l.steps)add(right,'div',step.at.slice(0,10)+' · '+step.kind+' '+step.n+' → '+step.A+' available','note');
  add(right,'h3','What if the request changes?');
  const label=add(right,'label','Requested rounds'),input=add(label,'input');
  input.type='number';input.min=1;input.max=999;input.value='5';
  const result=add(right,'p');result.setAttribute('aria-live','polite');
  input.oninput=()=>{
   const n=input.valueAsNumber,c=Math.min(n,l.totals.A);
   result.textContent=input.validity.valid&&Number.isInteger(n)?c+' covered · '+(n-c)+' for review':'Enter 1–999 whole rounds.';
  };
  input.oninput();add(right,'p','Illustration only. The stored history stays unchanged.');
 }else{
  add(right,'h2','Opposing terms');
  for(const pair of plan.conflicts)for(const r of pair)button(right,r.quote,()=>render(1,r));
  add(right,'p','Confirm precedence before calculating any balance.');
 }
 button(right,'Export redacted hashes',()=>download(m),'export');
}
function evidence(m,ref){
 const grid=add(root,'div','','grid'),left=add(grid,'section'),right=add(grid,'section');
 add(left,'h2','Find a passage');
 add(left,'p','Search suggestions can miss paraphrases or surface unrelated terms. They grant no authority.');
 const q=add(left,'input');q.type='search';q.placeholder='Search this snapshot';q.setAttribute('aria-label',q.placeholder);
 const list=add(left,'div');
 const panel=add(left,'details');
 add(panel,'summary','Extracted proposals · '+m.plan.proposals.length);
 add(panel,'p','Parsed from synthetic language before verification. These suggestions cannot change a decision.');
 for(const t of m.plan.proposals){
   const label=t.actor?[t.kind,t.actor,t.action,t.n,'rounds'].join(' '):t.kind;
   const row=button(panel,label,()=>show(t.ref,true));
   add(row,'small',t.ref.sourceId+' · '+t.ref.revision+' · proposed');
 }
 const rows=m.docs.flatMap(d=>d.blocks.map(({startByte,endByte,text})=>({id:d.id,revision:d.revision,startByte,endByte,text})));
 function show(p,focus){
  right.replaceChildren();
  const d=m.docs.find(d=>d.id===(p.sourceId??p.id)&&d.revision===p.revision);
  const b=d.blocks.find(b=>b.startByte===p.startByte);
  add(right,'h2',d.id+' · '+d.revision);
  add(right,'p',(b.page?'Page '+b.page:'Block '+(b.index+1))+' · UTF-8 bytes ['+b.startByte+', '+b.endByte+')');
  const text=add(right,'div','','note');
  for(const block of d.blocks){
   if(block.index)text.append('\n');
   if(block===b)add(text,'mark',block.text);else text.append(block.text);
  }
  if(focus){right.tabIndex=-1;right.focus();}
 }
 q.oninput=()=>{
   list.replaceChildren();
   let hits;
   try{hits=q.value?retrieve({passages:rows,k:3,query:q.value}):rows;}
   catch{add(list,'p','Use a shorter query.');return;}
   if(!hits.length)add(list,'p','No matching passages.');
   for(const h of hits){
    const row=rows.find(p=>p.id===h.id&&p.revision===h.revision&&p.startByte===h.startByte);
    button(list,row.text,()=>show(row,true));
   }
 };
 q.oninput();show(ref??rows[0],!!ref);
}
function render(view=0,ref){
 root.replaceChildren();
 tabs.forEach((tab,i)=>{if(i===view)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');});
 const m=models[choice.selectedIndex];
 document.querySelector('#breadcrumb').textContent='STUDIO / '+m.project.toUpperCase()+' / EDITING / '+m.revision.toUpperCase();
 if(view===0)decision(m);
 if(view===1)evidence(m,ref);
 if(view===2){
  add(root,'h2','Atlas · Original agreement and supplement');
  const grid=add(root,'div','','grid');
  for(const i of [1,2]){
    const s=models[i],panel=add(grid,'section');
    add(panel,'small','KNOWN '+s.K.slice(0,10));
    add(panel,'h2',s.ledger?'Ready for review':'Clarification required');
    add(panel,'p',s.ledger?'Original agreement visible.':'A later record disputes authority to consume rounds.');
    button(panel,'Open snapshot',()=>{choice.selectedIndex=i;render();choice.focus();});
  }
 }
 if(view===3){
  const p=add(root,'section');add(p,'h2','Import checks');
  for(const x of models)add(p,'div',x.name+' · '+x.format.toUpperCase()+' · verified hashes · '+x.docs.length+' source(s)','note');
  add(p,'p','Empty text fixture · '+failed.reason+' · supply a readable source before review.');
 }
}
models.forEach((m,i)=>add(choice,'option',m.name).value=i);
choice.onchange=()=>render();
tabs.forEach((n,i)=>n.onclick=()=>render(i));
render();
