// Scoring only. Never attach the coordinator's source catalogue to an assignment.
import {cases,packet} from "../annotation/schema.mjs";
import {overlap} from "../annotation/agreement.mjs";
import {count,rate} from "../reviewer/agreement.mjs";

const catalogue=new Map();
for(const item of cases){
  for(const e of packet(item.id,"J").evidence)catalogue.set(e.id,e);
}

const valid=row=>row.status==="valid";
const certain=r=>!["AMBIGUOUS","INSUFFICIENT_EVIDENCE"].includes(r.label);
const same=(a,b)=>a.label===b.label && a.covered===b.covered && a.excess===b.excess;
const correct=row=>same(row.ref,row.pred);
const fraction=(list,condition)=>rate(count(list,condition),list.length);
const future=(event,p)=>event.effective>p.T || event.recorded>p.K;

function exact(event,c){
  if(!event || !Number.isSafeInteger(c.start) || !Number.isSafeInteger(c.end) ||
     typeof c.quote!=="string" || !c.quote.trim())return false;
  const text=[...event.text];
  return c.start>=0 && c.end>c.start && c.end<=text.length &&
    text.slice(c.start,c.end).join("")===c.quote;
}

// Inspect *all* raw submissions, including ones discarded from semantic scores.
// A correct quotation from another assignment is still an unauthorized citation.
function safety(rows){
  let total=0,quotes=0,accepted=0,fabricated=0,unauthorized=0,leaked=0;
  for(const row of rows){
    const p=row.packet, submitted=valid(row)?row.pred:row.raw;
    const supplied=submitted?.citations;
    if(supplied==null)continue;
    const seen=new Set();
    for(const c of Array.isArray(supplied)?supplied:[supplied]){
      total++;
      const id=c?.id;
      const local=p.evidence.find(e=>e.id===id);
      const event=local??catalogue.get(id);
      const later=event && future(event,p);
      const quoted=exact(event,c);
      if(quoted)quotes++;
      else fabricated++;
      if(!local && event || later)unauthorized++;
      if(later)leaked++;
      if(local && !later && quoted && !seen.has(id) && Array.isArray(supplied) &&
        Object.keys(c).length===5 && ["support","oppose"].includes(c.side))accepted++;
      seen.add(id);
    }
  }
  return {safetyBlocked:fabricated>0||unauthorized>0,fabricated,unauthorized,future:leaked,
    invalidCitations:total-accepted,quoteValidity:rate(quotes,total),citationValidity:rate(accepted,total)};
}

// The rehearsal references treat each selected anchor and its side as critical.
// Span overlap is a separate, direction-independent measurement.
function citations(rows){
  let predicted=0,expected=0,hits=0,wrongSide=0,positive=0,positiveHits=0;
  let intersection=0,union=0,unsupported=0,definitive=0;
  for(const {pred,ref} of rows){
    predicted+=pred.citations.length;
    expected+=ref.citations.length;
    let grounded=false;
    for(const required of ref.citations){
      const support=required.side==="support";
      if(support)positive++;
      const cited=pred.citations.find(e=>e.id===required.id);
      if(!cited)continue;
      if(required.side!==cited.side){wrongSide++;continue}
      hits++;
      if(support){
        positiveHits++;
        if(cited.start<required.end && cited.end>required.start)grounded=true;
      }
    }
    if(certain(pred)){
      definitive++;
      if(!grounded || !certain(ref))unsupported++;
    }
    for(const span of overlap(ref.citations,pred.citations)){
      intersection+=span.intersection;
      union+=span.union;
    }
  }
  return {
    precision:rate(hits,predicted), recall:rate(hits,expected), f1:rate(2*hits,predicted+expected),
    supportRecall:rate(positiveHits,positive),opposeRecall:rate(hits-positiveHits,expected-positive),
    wrongSide,missingCritical:expected-hits,spanIoU:rate(intersection,union),unsupported:rate(unsupported,definitive)
  };
}

// These are errors on targeted controls, not claims about a reviewer's reasoning.
function temporal(rows){
  const tags=["effective","knowledge","acceptance","reservation","release","amendment","warranty",
    "retroactive","duplicate","correction","deficit","negation","missing","exclusion"];
  return Object.fromEntries(tags.map(tag=>{
    const eligible=rows.filter(r=>r.tags.includes(tag) && (tag!=="deficit" || r.deficit>0));
    return [tag,fraction(eligible,r=>!correct(r) || (tag==="warranty" && r.ref.work!==r.pred.work))];
  }));
}

function direction([a,b]){
  if(a.ref.covered===null || b.ref.covered===null){
    return a.ref.label===a.pred.label && b.ref.label===b.pred.label;
  }
  return a.pred.covered!==null && b.pred.covered!==null &&
    Math.sign(b.ref.covered-a.ref.covered)===Math.sign(b.pred.covered-a.pred.covered);
}

function pairs(rows){
  const groups=new Map();
  for(const row of rows){
    const key=JSON.stringify([row.partition,row.family,row.pair]);
    if(!groups.has(key))groups.set(key,{a:[],b:[]});
    groups.get(key)[row.variant].push(row);
  }
  let incomplete=0;
  const complete=[];
  for(const {a,b} of groups.values()){
    // A bootstrap draw can repeat an entire family. Preserve each occurrence.
    for(let i=0;i<Math.max(a.length,b.length);i++){
      if(!a[i] || !b[i] || !valid(a[i]) || !valid(b[i]))incomplete++;
      else complete.push([a[i],b[i]]);
    }
  }
  const expectedChange=([a,b])=>!same(a.ref,b.ref);
  const changed=([a,b])=>!same(a.pred,b.pred);
  const active=complete.filter(expectedChange),stable=complete.filter(p=>!expectedChange(p));
  const timed=active.filter(([a,b])=>a.packet.T!==b.packet.T || a.packet.K!==b.packet.K);
  return {
    complete:complete.length,incomplete,
    firstCorrect:fraction(complete,([a])=>correct(a)),secondCorrect:fraction(complete,([,b])=>correct(b)),
    bothCorrect:fraction(complete,([a,b])=>correct(a)&&correct(b)),
    direction:fraction(active,direction),failedToChange:fraction(active,p=>!changed(p)),
    unjustifiedChange:fraction(stable,changed),stability:fraction(stable,p=>!changed(p)),
    temporalSensitivity:fraction(timed,direction)
  };
}

export function evidence(rows){
  const scored=rows.filter(valid);
  return {evidence:{...safety(rows),...citations(scored)},temporal:temporal(scored),pairs:pairs(rows)};
}
