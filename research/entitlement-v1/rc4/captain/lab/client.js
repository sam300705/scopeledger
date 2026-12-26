const root=document.querySelector('#root'),tabs=[...document.querySelectorAll('nav button')];
const names=['RC3','RC4 original','Successor','Follow-up'];
function add(parent,tag,text='',cls=''){
 const n=document.createElement(tag);n.textContent=text;n.className=cls;parent.append(n);return n;
}
function button(box,label,fn,cls='tile'){
 const b=add(box,'button',label,cls);b.onclick=fn;return b;
}
function select(box,label,items,value){
 const s=add(add(box,'label',label),'select');
 for(const [i,t] of items.entries())add(s,'option',t).value=i;
 s.value=value;return s;
}
function results(){
 const box=add(root,'section');
 add(box,'span','Retain RC3','tag');
 add(box,'h2','716 questions · 524 answerable · 192 negative');
 add(box,'p','The successor lost recall on the independent test. The follow-up used those examples during development and needs fresh evaluation.');
 const table=add(box,'table');
 for(const [i,r] of [null,...report.metrics].entries()){
  const tr=add(table,'tr');
  const cells=r?[names[i-1],(100*r.recallAt3).toFixed(1)+'%',r.mrrAt3.toFixed(3),r.negativeHits]:['Run','Recall@3','MRR@3','False hits'];
  cells.forEach((s,j)=>add(tr,i&&j?'td':'th',s));
 }
 add(box,'p','Recall averages the share of expected evidence found. MRR measures how early the first expected passage appeared. False hits count negative questions with a suggestion.');
 button(box,'Inspect individual questions →',()=>render(1),'');
}
function passages(){
 const filters=add(root,'div','','controls');
 const families=['All families',...new Set(report.rows.map(r=>r.family))];
 const family=select(filters,'Family',families,0);
 const model=select(filters,'Run',names,2);
 const list=add(root,'div'),stage=add(root,'div');
 function populate(){
   list.replaceChildren();
   const rows=report.rows.filter(r=>!+family.value||r.family===families[family.value]);
   const picker=select(list,'Question',rows.map(r=>r.query),0);
   function show(){
     stage.replaceChildren();
     const i=+model.value,r=rows[picker.value];
     add(stage,'p',r.industry+' · '+r.family+(i===3?' · After exposure':''));
     add(stage,'h2',r.query);
     const grid=add(stage,'div','','grid'),left=add(grid,'section'),right=add(grid,'section');
     function inspect(j){
       const p=r.passages[j];right.replaceChildren();
       add(right,'h2',p.id+' · '+p.revision);
       add(right,'p','UTF-8 bytes ['+p.startByte+', '+p.endByte+')');
       const raw=new TextEncoder().encode(r.sources[p.id]);
       const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
       const a=add(right,'article',decode(raw.slice(0,p.startByte)));
       add(a,'mark',p.text);a.append(decode(raw.slice(p.endByte)));
     }
     add(left,'h2',names[i]+' suggestions');
     if(!r.hits[i].length)add(left,'p','No suggestion');
     r.hits[i].forEach((j,pos)=>{
       const b=button(left,r.passages[j].text,()=>inspect(j));
       add(b,'small',(pos+1)+' · '+(r.gold.includes(j)?'Expected':'Other passage'));
       if(i===2)add(b,'small',r.reasons[pos].join(' · ')||'Prior rank retained');
     });
     add(left,'h2','Expected evidence');
     if(!r.gold.length)add(left,'p','No passage expected');
     for(const j of r.gold)button(left,r.passages[j].text,()=>inspect(j));
     const all=add(left,'details');add(all,'summary','Browse the full passage pool');
     r.passages.forEach((p,j)=>button(all,p.text,()=>inspect(j)));
     inspect(r.hits[i][0]??r.gold[0]??0);
   }
   picker.onchange=model.onchange=show;show();
 }
 family.onchange=populate;populate();
}
function conflicts(){
 const grid=add(root,'div','','grid');
 for(const {K,review,bundle} of report.snapshots){
  const p=add(grid,'section');
  add(p,'small','KNOWN '+K.slice(0,10));
  add(p,'h2',review.status==='clarify'?'Clarification required':'Review only');
  for(const e of review.links)add(p,'p',e.from+' '+e.kind.toLowerCase()+' '+e.to);
  for(const issue of review.issues)add(p,'span',issue.kind,'tag');
  for(const t of review.terms){
   const conflict=review.conflicts.some(c=>c.refs.some(r=>r.sourceId===t.ref.sourceId&&r.startByte===t.ref.startByte));
   const block=report.documents[t.ref.sourceId==='agreement'?0:1][t.ref.index];
   add(p,'p',t.key+' · '+(block.page?'page '+block.page:'block '+(block.block+1))+(conflict?' · conflict':''));
   add(p,'article',block.quote);
  }
  const audit=add(p,'details');add(audit,'summary','Inspect redacted export');
  add(audit,'article',JSON.stringify(bundle,null,2));
  button(audit,'Save hashes',()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(bundle)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='review-'+K.slice(0,10)+'.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
 }
}
function render(i){
 tabs.forEach((n,j)=>i===j?n.setAttribute('aria-current','page'):n.removeAttribute('aria-current'));
 root.replaceChildren();[results,passages,conflicts][i]();
}
tabs.forEach((b,i)=>b.onclick=()=>render(i));render(0);
