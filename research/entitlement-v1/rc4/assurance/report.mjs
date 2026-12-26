import {corpus,key} from './audit.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import a from './rc3.json' with {type:'json'}
import b from './rc4.json' with {type:'json'}
import paired from './paired.json' with {type:'json'}
const cases=corpus().map((r,i)=>{
  const rank=(list,p)=>list.findIndex(h=>key(h)===key(p))+1
  const pair=paired.pairs[i]
  const kind=pair.falseHit!==null?b.details[i].any?'False hit':'Abstained':
    pair.coverage<0?'Regression':pair.coverage>0?'Gain':
    b.details[i].coverage===1?'Complete':b.details[i].coverage?'Partial':'Miss'
  return {i,kind,f:r.family,q:r.query,lines:r.passages.map(p=>[p.text,
    !!rank(r.gold,p),rank(a.details[i].hits,p),rank(b.details[i].hits,p)])}
})
const summary=({metrics,families})=>({All:metrics,...families})
const data=JSON.stringify([cases,summary(a),summary(b)]).replaceAll('<','\\u003c')
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ScopeLedger · Independent evidence study</title>
<style>
*{box-sizing:border-box}body{max-width:1060px;margin:auto;padding:4vw 3vw;background:#f6f5f0;color:#182b32;font:16px/1.55 system-ui}
header{border-top:6px solid #176659;padding:16px 0}h1{font:clamp(30px,5vw,54px)/1.1 Georgia;margin:16px 0}small{letter-spacing:2px;color:#176659;font-weight:bold}
select,input{max-width:100%;padding:10px;font:inherit;border:1px solid #899;border-radius:5px;background:white}table{width:100%;border-collapse:collapse;margin:12px 0 26px;font-variant-numeric:tabular-nums}
th,td{text-align:right;padding:6px;border-bottom:1px solid #ccd6d3}th:first-child,td:first-child{text-align:left}details{background:white;padding:12px;margin:6px 0;border-left:4px solid #9baea7}summary{cursor:pointer}b,.loss{color:#9c351d}.good{color:#106052}details p{margin:8px 0}strong{color:#106052}
</style>
<header><small>SCOPELEDGER / RC4 / INDEPENDENT ASSURANCE</small><h1>Evidence retrieval comparison</h1>
<b>Hold replacement</b> · 21 coverage regressions · 0 gains · 192 negative queries</header>
<label>Scenario <select id="family"></select></label>
<p id="counts"></p><table><thead><tr><th>Metric</th><th>RC3</th><th>RC4</th><th>Δ pp</th></tr></thead><tbody id="scores"></tbody></table>
<p>Recall measures the fraction of required evidence found. Precision uses three slots. Lower false-hit and invalid rates are better. A dash means no applicable cases.</p>
<h2>Inspect ranked evidence</h2>
<select id="status" aria-label="Outcome"></select> <input id="search" type="search" placeholder="Search queries or case ID" aria-label="Search queries">
<p id="total"></p><section id="list"></section>
<script>
const [cases,a,b]=${data}
const get=id=>document.getElementById(id)
const add=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
for(const f of Object.keys(a)) add(get('family'),'option',f)
for(const k of ['All',...new Set(cases.map(r=>r.kind))]) add(get('status'),'option',k)
const pct=x=>x==null?'—':(100*x).toFixed(2)+'%'
function draw(){
 const f=get('family').value,s=get('status').value,q=get('search').value.toLowerCase()
 const x=a[f],y=b[f]
 get('counts').textContent=x.count+' queries · '+x.answerable+' answerable · '+x.multi+' multi-evidence · '+x.negative+' negative'
 get('scores').replaceChildren()
 for(const [k,title] of Object.entries({recallAt1:'Recall @1',recallAt3:'Recall @3',precisionAt3:'Precision @3',mrrAt3:'MRR @3',complete:'Complete',partial:'Partial',multiComplete:'Multi complete',multiPartial:'Multi partial',falseHitRate:'False hits',invalidRate:'Invalid'})){
  const row=add(get('scores'),'tr','')
  for(const value of [title,pct(x[k]),pct(y[k])])add(row,'td',value)
  const delta=add(row,'td',x[k]==null?'—':((y[k]-x[k])*100).toFixed(2))
  if(y[k]<x[k])delta.className='loss'
 }
 const filtered=cases.filter(r=>(f==='All'||r.f===f)&&(s==='All'||r.kind===s)&&(r.i+' '+r.q.toLowerCase()).includes(q))
 get('total').textContent=filtered.length+' matches · expand to see gold labels and ranks'
 get('list').replaceChildren()
 for(const r of filtered){
  const panel=add(get('list'),'details','')
  add(panel,'summary','#'+r.i+' · '+r.kind+' · '+r.q)
  panel.ontoggle=()=>{
   if(!panel.open||panel.children.length>1)return
   for(const [text,g,u,v] of r.lines){
    const p=add(panel,'p','')
    add(p,g?'strong':'span',(g?'Gold':'Other')+' · RC3 '+(u||'–')+' / RC4 '+(v||'–')+' · ')
    p.append(text)
   }
  }
 }
}
for(const id of ['family','status','search'])get(id).oninput=draw
draw()
</script></html>`
if(process.argv.includes('--write'))writeFileSync('report.html',html)
else assert(readFileSync('report.html','utf8')===html)
