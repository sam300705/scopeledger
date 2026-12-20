// Offline, fictional author glosses. Neither annotations nor model training data.
import {languageHint,decompose} from '../features/analysis/domain'
const pairs=[
 ['2 pages jodo','Add 2 pages'],
 ['3 reports mat jodo','Do not add 3 reports'],
 ['SMS nahi chahiye','Do not include SMS'],
 ['2 पेज जोड़ो','Add 2 pages'],
 ['3 रिपोर्ट मत जोड़ो','Do not add 3 reports'],
 ['Add 2 pages and include SMS nahi','Add 2 pages without SMS'],
 ['📱 १२ पेज मत जोड़ो','Do not add 12 pages'],
 ['४ pages jodo aur २ reports nahi','Add 4 pages without 2 reports']
] as const
function anchors(text:string){
 return [...text.matchAll(/[0-9०-९]+|\b(?:mat|nahi|not|without)\b|मत|नहीं/giu)]
   .map(m=>({value:m[0],start:m.index,end:m.index+m[0].length}))
}
function quantities(text:string){
 return anchors(text).filter(a=>/^[0-9०-९]/.test(a.value))
   .map(a=>a.value.replace(/[०-९]/g,d=>String(d.charCodeAt(0)-0x966))).join(',')
}
function negatives(text:string){
 return anchors(text).filter(a=>!/^[0-9०-९]/.test(a.value)).length
}
const rows=pairs.map(([original,gloss])=>{
 const items=decompose(original)
 const joined=items.join(' ')
 const hint=languageHint(original)
 const negations=negatives(original)
 return {original,gloss,hint,items,originalOffsetsUTF16:anchors(original),glossOffsetsUTF16:anchors(gloss),
  quantitiesPreserved:quantities(original)===quantities(joined)&&quantities(original)===quantities(gloss),
  negationCountPreserved:negations===negatives(joined)&&negations===negatives(gloss),
  reviewNegationScope:negations>0&&(items.length>1||hint==='Likely English'||quantities(original).includes(','))}
})
console.log(JSON.stringify({rows,counts:{
 pairs:rows.length,quantities:rows.filter(r=>r.quantitiesPreserved).length,
 negationCounts:rows.filter(r=>r.negationCountPreserved).length,
 flagged:rows.filter(r=>r.reviewNegationScope).length
}},null,2))
