// Coordinator only. The caller supplies validated original first passes or
// explicit null (missing) / "invalid". Adjudications never enter this module.
import {agreement as categorical,count,rate} from "../reviewer/agreement.mjs";
import {labels} from "./schema.mjs";

const abstains=r=>["AMBIGUOUS","INSUFFICIENT_EVIDENCE"].includes(r.label);
const present=r=>r!==null&&r!=="invalid";
const same=(a,b)=>a.size===b.size&&[...a].every(x=>b.has(x));
const spans=rows=>new Set(rows.map(c=>JSON.stringify([c.id,c.side,c.start,c.end])));

// Each code point is counted at most once per anchor, even across overlapping
// selections. Offsets from distinct sources must never intersect.
export function overlap(a,b,side){
  const selected=rows=>rows.filter(c=>!side||side===c.side);
  const left=selected(a),right=selected(b);
  const ids=new Set([...left,...right].map(c=>c.id));
  const points=(rows,id)=>{
    const set=new Set();
    for(const c of rows)if(c.id===id)for(let i=c.start;i<c.end;i++)set.add(i);
    return set;
  };
  return [...ids].sort().map(id=>{
    const x=points(left,id),y=points(right,id);
    const intersection=count([...x],i=>y.has(i));
    const union=x.size+y.size-intersection;
    return {id,intersection,union,iou:union?intersection/union:null};
  });
}

const pooled=anchors=>{
  let intersection=0,union=0;
  for(const row of anchors){intersection+=row.intersection;union+=row.union}
  return {intersection,union,iou:union?intersection/union:null};
};

function compare({id,A,B}){
  const bothNumeric=A.covered!==null&&B.covered!==null;
  const numeric=bothNumeric?A.covered===B.covered&&A.excess===B.excess:null;
  const citation=same(spans(A.citations),spans(B.citations));
  return {
    id,label:A.label===B.label,numeric,abstention:abstains(A)===abstains(B),citation,
    span:overlap(A.citations,B.citations),
    support:overlap(A.citations,B.citations,"support"),
    oppose:overlap(A.citations,B.citations,"oppose")
  };
}

function summary(rows){
  const pairs=rows.filter(({A,B})=>present(A)&&present(B));
  const comparisons=pairs.map(compare);
  const responses=rows.flatMap(({A,B})=>[A,B]);
  const matches=field=>{
    const eligible=comparisons.filter(c=>c[field]!==null);
    return rate(count(eligible,c=>c[field]),eligible.length);
  };
  return {
    scheduled:rows.length,paired:pairs.length,
    missing:count(responses,r=>r===null),invalid:count(responses,r=>r==="invalid"),
    classification:categorical(pairs,"label",labels),
    numeric:matches("numeric"),abstention:matches("abstention"),
    onlyAAbstains:count(pairs,({A,B})=>abstains(A)&&!abstains(B)),
    onlyBAbstains:count(pairs,({A,B})=>abstains(B)&&!abstains(A)),
    exactCitations:matches("citation"),
    span:pooled(comparisons.flatMap(c=>c.span)),
    support:pooled(comparisons.flatMap(c=>c.support)),
    oppose:pooled(comparisons.flatMap(c=>c.oppose)),
    disagreements:comparisons.filter(c=>!c.label||c.numeric===false||!c.citation).map(c=>c.id),
    comparisons
  };
}

export function agreement(rows){
  const families=Object.fromEntries([...new Set(rows.map(r=>r.family))].map(family=>
    [family,summary(rows.filter(r=>r.family===family))]));
  const {comparisons,...overall}=summary(rows);
  return {...overall,families};
}
