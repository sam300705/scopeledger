import data from './results.json' with {type:'json'}
const {counts,results,properties,seed}=data
const norm=results.filter(r=>r.kind==='normative')
const passed=rows=>rows.filter(r=>!r.severity).length
const groups=Object.groupBy(norm,r=>r.family)
const rows=Object.entries(groups).map(([k,v])=>[k,passed(v),v.length])
const props=Object.entries(properties).map(([k,v])=>[k,v.total-v.failed.length,v.total])
const bars=items=>items.map(([name,n,total])=>`<div class="row"><span>${name}</span><meter aria-label="${name}" min="0" max="${total}" value="${n}"></meter><b>${n} / ${total}</b></div>`).join('')
const cards=Object.entries({'Catalog entries':results.length,'Normative passes':passed(norm),'Normative failures':norm.length-passed(norm),'Frozen P0':norm.filter(r=>r.severity==='P0').length,'Unsupported':counts.unsupported}).map(([label,value])=>`<div><strong>${value}</strong>${label}</div>`).join('')
console.log(`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ScopeLedger • Independent evaluation</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f5ef;color:#162c31;font:16px/1.5 system-ui,sans-serif}
main{max-width:1120px;margin:auto;padding:4vw}header{border-top:5px solid #155e56;padding-top:18px}
small{font:700 13px monospace;letter-spacing:.12em;color:#155e56}
h1{font:normal clamp(36px,6vw,65px)/1.05 Georgia,serif;letter-spacing:-.04em;margin:22px 0}
h2{font-size:19px;margin:0 0 15px}p{max-width:80ch}section,article{background:white;border:1px solid #cdd8d4;border-radius:12px;padding:22px;min-width:0}
.grid,.cards{display:grid;gap:14px;margin:20px 0;grid-template-columns:1fr 1fr}
.cards{grid-template-columns:repeat(5,1fr);background:#143639;color:white;font-size:14px}
strong{display:block;font:500 38px Georgia;margin-bottom:5px;color:#acf1d8}
aside{padding:16px 20px;border-left:4px solid #ae4724;background:#ffeadb;color:#712d15}
.row{display:grid;grid-template-columns:105px 1fr 80px;align-items:center;gap:6px;padding:7px 0;font-size:14px}
meter{width:100%;accent-color:#126555}meter::-webkit-meter-optimum-value{background:#167464}
b{text-align:right}code,li,footer{overflow-wrap:anywhere}select{font:inherit;padding:8px;max-width:100%}
:focus-visible{outline:3px solid #095ac0;outline-offset:4px}ul{padding:0;list-style:none}
li{border-top:1px solid #d6ddda;padding:12px 0}li span{display:block;font-size:14px;color:#43595d}
footer{padding:20px 0;font-size:14px} @media(max-width:760px){.grid{grid-template-columns:1fr}.cards{grid-template-columns:1fr 1fr}.row{grid-template-columns:96px 1fr 73px}article,section{padding:14px}}
</style>
<main><header><small>SCOPELEDGER / RESEARCH 01</small><h1>Resolver evaluation</h1>
<p>Independent public fixtures · ${norm.length} normative cases · ${counts.anchor} acceptance anchors · ${counts.exploratory} exploratory probes</p></header>
<section class="cards">${cards}</section>
<aside><b>Post-freeze P0</b> · A wrong-tenant request distinguished unsupported versions from unavailable packets. Check scope before returning diagnostics. This extra probe is outside the frozen counts.</aside>
<div class="grid"><article><h2>Normative agreement</h2>${bars(rows)}<p>Three mandate scope mismatches returned unavailable. The expected response was clarify. Neither exposes amounts.</p></article>
<article><h2>Paired transformations</h2>${bars(props)}<p>Repeat checks compare serialized decisions. Future probes compare a hidden source against omission.</p></article></div>
<section><h2>Case explorer</h2>
<label for="view">Show </label><select id="view"><option value="failed">Normative failures</option><option>normative</option><option>anchor</option><option>exploratory</option><option>unsupported</option><option>all</option></select>
<p role="status"></p><ul></ul></section>
<footer>Public synthetic development data only. Related fixtures cannot estimate real-world accuracy, safety or reviewer benefit. All three anchors matched. Five exploratory mismatches concern foreign rows and repeated references.<br>
Seed ${seed} · Node 24 · <code>node compare.mjs</code><br>
Lead e6d04969fc035a48d634f7ab4ae517445673fe5a<br>Freeze 46398150807080b0b0e2a0d2afc6ddf8d23bb257</footer></main>
<script>
const data=${JSON.stringify(results).replaceAll('<','\\u003c')}
const menu=document.querySelector('select'),list=document.querySelector('ul')
function render(){
 const rows=data.filter(r=>menu.value==='failed'?r.kind==='normative'&&r.severity:menu.value==='all'||r.kind===menu.value)
 document.querySelector('[role=status]').textContent=rows.length+' entries'
 list.replaceChildren()
 for(const r of rows){
 const li=document.createElement('li'),line=document.createElement('span')
 li.textContent=r.id+' · '+(r.severity||r.kind)
 line.textContent=r.expected?'Expected '+r.expected+' · Observed '+r.observed+' · '+(r.reason||'opaque')+(r.actual?' · Free '+r.actual.available+', covered '+r.actual.covered+', excess '+r.actual.excessForReview:''):'No v1 representation'
 li.append(line);list.append(li)
 }
}
menu.addEventListener('change',render);render()
</script></html>`)
