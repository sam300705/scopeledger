import {results,properties,norms,byFamily,stats} from './summary.mjs'
import data from './results.json' with {type:'json'}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const other=results.filter(r=>r.category==='exploratory')
const summary=rows=>Object.entries(stats(rows)).map(([k,n])=>k+' '+n).join(' · ')
const cards=[['Executable',results.length],['Normative',stats(norms).pass+' / '+norms.length],['Exploratory',stats(other).pass+' / '+other.length],['Unsupported',data.unsupported.length]]
const bar=(label,n,total)=>`<div class="bar"><span>${label}</span><meter min="0" max="${total}" value="${n}" aria-label="${label}"></meter><b>${n} / ${total}</b></div>`
const qty=a=>a?' ('+[a.available,a.covered,a.excessForReview].join(' / ')+')':''
console.log(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>ScopeLedger | RC2 independent assurance</title>
<style>
*{box-sizing:border-box}body{font:16px/1.55 system-ui,sans-serif;background:#f1f4f3;color:#172e36;margin:0}
main{max-width:1180px;margin:auto;padding:4vw}header{border-top:5px solid #0b6461;padding-top:20px}
h1{font:normal clamp(34px,5vw,64px)/1.08 Georgia;margin:18px 0}
small{font:700 13px monospace;color:#075956;letter-spacing:.1em}
h2{font-size:20px;margin:0 0 14px}p{max-width:82ch;overflow-wrap:anywhere}section,article,details{background:white;border-radius:12px;border:1px solid #cdd9d8;padding:22px;min-width:0}
.grid,.cards{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:20px 0}
.cards{background:#11363c;color:white;font-size:14px;grid-template-columns:repeat(4,1fr)}
strong{display:block;color:#a1efdf;font:36px Georgia;margin-bottom:6px}
aside{border-left:4px solid #ab4519;background:#ffebdd;color:#702803;padding:18px}
.bar{display:grid;align-items:center;grid-template-columns:120px 1fr 96px;gap:6px;padding:4px 0;font-size:14px}
meter{width:100%}meter::-webkit-meter-optimum-value{background:#147669}b{text-align:right}
summary{cursor:pointer;font-weight:bold}details{margin-top:16px}
select,input{display:block;font:inherit;border:1px solid #597479;padding:8px;width:100%;background:white;color:inherit;border-radius:5px}
:focus-visible{outline:3px solid #184bbf;outline-offset:4px}
li{list-style:none;border-top:1px solid #cdd9d8;padding:12px 0;overflow-wrap:anywhere}li span{display:block;color:#39545a;font-size:14px}
ul{padding:0}code,footer{overflow-wrap:anywhere}footer{font-size:14px;margin:20px 0}
@media(max-width:760px){.grid{grid-template-columns:1fr}.cards{grid-template-columns:1fr 1fr}strong{font-size:24px}section,article,details{padding:12px}.bar{grid-template-columns:98px 1fr 84px;font-size:13px}}
</style><main>
<header><small>SCOPELEDGER / RC2 ASSURANCE</small><h1>How did RC1 handle V2 clauses?</h1>
<p>Historical resolver · 430b9d32007844572cfa287bf565610125328b5e<br>Independent public fixtures. Future RC2 candidate untested.</p></header>
<section class="cards">${cards.map(([k,n])=>`<div><strong>${n}</strong>${k}</div>`).join('')}</section>
<aside><b>Priority requires review.</b> A post-freeze check found that a replacement without a ROOT issuer could displace opposition when another grant existed. The frozen notice case also returned quantities with missing receipt. See INDEPENDENT-REVIEW.md for policy questions and the separate source ID correction.</aside>
<div class="grid"><article><h2>Normative matches by family</h2>
${byFamily.map(r=>bar(r.family,r.normative.pass,Object.values(r.normative).reduce((a,b)=>a+b,0))).join('')}
<p>Normative · ${summary(norms)}<br>Exploratory · ${summary(other)}</p>
<p>Severity labels describe raw scorer flags. One P1 comes from a duplicate fixture source. Exploratory flags require policy review.</p>
<h2>Evidence and history</h2><p>50/50 evidence cases matched. Nine successful calls lacked clause citations because those clauses were inactive, unrelated or unnecessary.</p>
<p>V1 historical lead 178/181, corrected RC1 181/181 on known cases. V2 uses different inputs and denominators.</p></article>
<article><h2>Paired checks · seed ${data.seed}</h2>
${Object.entries(properties).map(([name,r])=>bar(name,r.passed,r.passed+r.failed.length+r.invalid.length)).join('')}
<p>${Object.values(properties).reduce((n,r)=>n+r.invalid.length,0)} invalid pairs. Each property reuses the same 1,250 base histories.</p></article></div>
<section><h2>Explore frozen results</h2><div class="grid">
<label>Search scenario ID<input type="search" id="query"></label>
<label>Filter<select id="filter"><option value="fail">All mismatches</option><option>all</option><option>normative</option><option>exploratory</option><option>P0</option><option>P1</option></select></label></div>
<p role="status"></p>Amounts show available / covered / excess.<ul>
${results.map(r=>`<li data-id="${r.id}" data-cat="${r.category}" data-severity="${r.severity??''}"><b>${r.id}</b> · ${r.category} · ${r.severity??'match'}<span>Expected ${r.expected}${qty(r.amounts)} → observed ${r.observed}${qty(r.actual)}</span><span>${esc(r.reason??'Opaque response')} · ${esc([...r.flags,...r.notes].join(', '))}</span></li>`).join('\n')}
</ul></section>
<details><summary>Reproduction and limitations</summary><p>Run <code>bash verify.sh</code> in rc2/assurance on the pinned tree. Inspect a row with <code>node run.mjs ID</code>. Use <code>node followup.mjs</code> for the separate priority example.</p>
<p>Unsupported: ${data.unsupported.join(', ')}. Correlated public fixtures cannot establish human usefulness, legal correctness, production safety or population accuracy.</p></details>
<footer>Freeze e922cd26b09a2da029422c0b41734611c0e1e65f · Node 24 · synthetic development evidence</footer>
</main><script>
const q=document.querySelector('#query'),f=document.querySelector('#filter')
function show(){
 let n=0
 for(const li of document.querySelectorAll('li')){
 const {id,cat,severity}=li.dataset
 li.hidden=!(id.toLowerCase().includes(q.value.toLowerCase())&&(f.value==='all'||f.value===cat||f.value===severity||f.value==='fail'&&severity))
 if(!li.hidden)n++
 }
 document.querySelector('[role=status]').textContent=n+' matching scenarios'
}
q.oninput=f.onchange=show;show()
</script></html>`)
