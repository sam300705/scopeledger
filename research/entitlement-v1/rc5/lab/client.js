const tabs=[...document.querySelectorAll('nav button')],select=document.querySelector('#snapshot'),root=document.querySelector('#root');
const add=(p,t,text='',cls='')=>{const n=document.createElement(t);n.textContent=text;n.className=cls;p.append(n);return n;};
function button(p,text,fn,cls='tile'){const n=add(p,'button',text,cls);n.onclick=fn;return n;}
function picker(p,title,labels,action){
 const s=add(add(p,'label',title),'select');
 labels.forEach((l,i)=>add(s,'option',l).value=i);
 s.onchange=()=>action(+s.value);return s;
}
function grid(){
 const g=add(root,'div','','grid');return [add(g,'section'),add(g,'section')];
}
let page=0,q=0;
const view=()=>data.views[+select.value];
function cite(box,c){
 const b=button(box,c.quote,()=>render(2,c));
 add(b,'small',(c.sourceId??c.id)+' · '+c.revision+' · bytes '+c.startByte+'–'+c.endByte+' ↗');
}
function download(bundle){
 const a=document.createElement('a');a.download='atlas-review.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(bundle,null,2)],{type:'application/json'}));a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function overview(v){
 const a=v.answer,l=a.ledger;
 const hero=add(root,'div','',l?'hero':'hero hold');
 add(hero,'small','EFFECTIVE AND KNOWN THROUGH '+v.p.K.slice(0,10));
 add(hero,'h2',l?'Verified inventory · review only':'Balance withheld · '+a.reason);
 if(l){
  const row=add(hero,'div','','row');
  for(const [label,key] of [['Granted','G'],['Consumed','C'],['Held','H'],['Available','A']]){
   const cell=add(row,'div');add(cell,'strong',l.totals[key]);add(cell,'small',label);
  }
 }else add(hero,'p',a.question);
 const [left,right]=grid();
 add(left,'h2',l?'Review a request':'Resolve the conflict');
 if(l){
  const bar=add(left,'div','','track');add(bar,'span').style.width=l.totals.C/l.totals.G*100+'%';
  add(left,'p',a.summary);
  const input=add(add(left,'label','Requested rounds'),'input');
  input.type='number';input.min=1;input.max=999;input.value=4;
  const out=add(left,'div','','note');out.setAttribute('aria-live','polite');
  input.oninput=()=>{
    const n=input.valueAsNumber,c=Math.min(n,l.totals.A);
    out.textContent=input.validity.valid&&Number.isInteger(n)?c+' covered · '+(n-c)+' requiring additional authority':'Enter 1–999 whole rounds.';
  };
  input.oninput();
  add(left,'p','Changing this scenario never reserves rounds.');
 }else add(left,'p',a.question);
 if(a.warnings.length)add(left,'div','Message and invoice evidence cannot increase this allowance.','note alert');
 for(const i of a.warnings)cite(left,a.evidence[i]);
 button(left,'Export reviewed source hashes',()=>download(v.bundle),'export');
 add(right,'h2','Evidence behind the decision');
 for(const t of a.trace){
   const details=add(right,'details');details.open=t===a.trace.at(-1);
   add(details,'summary','Event · '+t.event);
   for(const i of t.path)cite(details,a.evidence[i]);
 }
}
function questions(v){
 const [left,right]=grid();
 add(left,'h2','Search reviewed passages');
 add(left,'p','Select a precomputed offline MiniLM query.');
 picker(left,'Question',data.questions,i=>{q=i;render(1);}).value=q;
 const search=v.queries[q].search;
 for(const r of search.rows){
  const e=v.answer.evidence.find(x=>x.id===r.hit.id&&x.startByte===r.hit.startByte);
  cite(left,e);
  add(left,'small','Ranking score '+r.score.toFixed(3)+' · '+(r.reasons.join(', ')||'semantic and lexical evidence'));
 }
 if(!search.rows.length)add(left,'p','No suggestion for this snapshot.');
 add(right,'h2','Reviewed facts');
 add(right,'p',v.answer.summary??v.answer.question);
 add(right,'div','Independent testing returned false hits on 500 of 600 unsupported questions. Verify every suggestion.','note alert');
 button(right,'Explore connected records',()=>render(3));
}
function sources(v,ref){
 const [left,right]=grid();add(left,'h2','Document inventory');
 const show=(d,r)=>{
  right.replaceChildren();add(right,'h2',d.id+' · '+d.revision);
  const a=add(right,'article','','note');
  d.blocks.forEach(b=>{if(b.index)a.append('\n');add(a,r&&r.startByte===b.startByte?'mark':'span',b.text);});
  add(right,'small','Text SHA-256 · '+d.textSha256);
 };
 for(const d of v.docs)button(left,d.id+' · '+d.blocks.length+' passages',()=>show(d));
 show(v.docs.find(d=>d.id===(ref?.sourceId??ref?.id))??v.docs[0],ref);
}
function graph(v){
 const [left,right]=grid(),g=v.graph;
 add(left,'h2','Evidence paths');
 add(left,'p',g.nodes.length+' nodes · '+g.edges.length+' links · Proposals only');
 const nodes=new Map(g.nodes.map(n=>[n.id,n])),edges=new Map(g.edges.map(e=>[e.id,e]));
 function show(n){
   right.replaceChildren();add(right,'h2',n.kind);for(const c of n.citations)cite(right,c);
   add(right,'h3','Adjacent records');
   for(const e of g.edges.filter(e=>[e.from,e.to].includes(n.id))){
     const other=nodes.get(e.from===n.id?e.to:e.from);
     button(right,(e.from===n.id?'→ ':'← ')+e.kind+' · '+other.kind,()=>show(other));
   }
 }
 picker(left,'All nodes',g.nodes.map((n,i)=>i+1+' · '+n.kind),i=>show(g.nodes[i]));
 const paths=v.queries[q].paths;
 for(const p of paths.slice(0,8))button(left,p.edges.map(id=>edges.get(id).kind).join(' → '),()=>show(nodes.get(p.id)));
 show(nodes.get(paths[0]?.id)??g.nodes[0]);
}
function history(){
 const box=add(root,'section');add(box,'h2','Review timeline');
 for(const v of data.views.slice().sort((a,b)=>a.p.K.localeCompare(b.p.K))){
  const b=button(box,v.p.K.slice(0,10)+' · '+v.name,()=>{select.value=data.views.indexOf(v);render(0);});
  add(b,'small',v.answer.summary??v.answer.question);
 }
}
function render(i,ref){
 page=i;root.replaceChildren();
 tabs.forEach((b,j)=>i===j?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 [overview,questions,sources,graph,history][i](view(),ref);
}
data.views.forEach((v,i)=>add(select,'option',v.name).value=i);
select.onchange=()=>render(0);
tabs.forEach((b,i)=>b.onclick=()=>render(i));render(0);
