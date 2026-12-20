import {fixture,offlinePreview,reviewedHistory} from "./fixtures/trusted-history";
import assert from "node:assert/strict";
import {test} from "node:test";
import {preview,type History,type Event} from "../features/entitlements/preview";
import {example,scope} from "../features/entitlements/example";

const march=(day:number)=>new Date(Date.UTC(2026,2,day)).toISOString();
const query=(day:number,known=day)=>({effective:march(day),known:march(known),demand:4});
const q=query(5,10);
const book=example(q);
const [grant,amend,used,held,release]=book.events;
const calculate=(events:Event[])=>preview(scope,q,{...book,events});
const correction={...release,recorded:march(5),effective:march(5)};
const reversal={...correction,kind:"reverse" as const,target:used.id,id:"Correction"};

test("knowledge and effective cutoffs are independent, inclusive and repeatable",()=>{
  const counts=[[5,5,0,4],[5,10,2,2],[5,11,2,2],[11,11,3,1]];
  const before=JSON.stringify(book);
  for(const [day,known,covered,excess] of counts){
    const input=query(day,known);
    const history=example(input);
    const output=preview(scope,input,history);
    assert.equal(output.status,"calculated");
    assert.equal(output.covered,covered);
    assert.equal(output.excess,excess);
    assert.equal(output.balance,covered);
    assert.deepEqual(preview(scope,input,{...history,events:[...history.events].reverse()}),output);
    assert.equal(output.challengesExcess.some(e=>e.id===amend.id),known>=10);
    assert.equal(output.supportsExcess.some(e=>e.id===held.id),true);
    if(known<10)assert.ok(!JSON.stringify(output).includes(amend.evidence.text));
  }
  assert.equal(JSON.stringify(book),before);
});

test("unknown history, unsupported periods, conflicts and missing evidence never yield numeric advice",()=>{
  const variants:History[]=[
    {...book,review:{...book.review,complete:false}},
    {...book,review:{...book.review,known:march(11)}},
    {...book,review:{...book.review,conflicts:["Unresolved precedence"]}},
    ...[{rule:" "},{reviewed:march(11)},{end:march(5)},{project:"foreign"},{baseline:"other"}]
      .map(patch=>({...book,term:{...book.term,...patch}})),
  ];
  for(const h of [...variants,undefined]){
    const r=preview(scope,q,h);
    assert.equal(r.status,"unknown");
    assert.equal(r.excess,null);
    assert.equal(r.balance,null);
    assert.ok(r.reason);
  }
  assert.deepEqual(preview(scope,q,variants[2]).conflicts,["Unresolved precedence"]);
  for(const patch of [{workspace:"other"},{unit:"hour"},{obligation:"warranty"},{period:"other"},
    {evidence:{...used.evidence,anchor:""}},{units:0},{units:1.2},{units:-1},{recorded:"invalid"}]){
    assert.equal(calculate([grant,{...used,...patch}]).status,"unknown");
  }
  for(const demand of [0,-1,1.25,Infinity,Number.MAX_SAFE_INTEGER+1])
    assert.equal(preview(scope,{...q,demand},book).status,"unknown");
});

test("corrections must refer to one visible compatible debit and cannot be reused",()=>{
  assert.equal(calculate([grant,used,reversal]).balance,2);
  assert.equal(calculate([grant,held,correction]).balance,5);
  for(const bad of [{...reversal,target:undefined},{...reversal,target:held.id},{...reversal,units:5},
    {...reversal,effective:march(2)},{...reversal,recorded:march(2)},{...correction,units:2}]){
    assert.equal(calculate([grant,used,held,bad]).status,"unknown");
  }
  for(const events of [[grant,reversal],[grant,used,used],[grant,used,reversal,{...reversal,id:"again"}],
    [grant,held,correction,{...correction,id:"again"}],[grant,{...used,recorded:march(12)},reversal]])
    assert.equal(calculate(events).status,"unknown");
});

test("deficits are not new demand and warranty work is not a revision round",()=>{
  const result=calculate([grant,{...used,units:9},held]);
  assert.equal(result.deficit,5);
  assert.equal(result.excess,4);
  assert.equal(calculate([grant,used,{...amend,units:-1}]).balance,0);
  assert.equal(calculate([grant,{...amend,units:Number.MAX_SAFE_INTEGER}]).status,"unknown");
  assert.equal(preview({...scope,obligation:"warranty"},q,book).status,"unknown");
  assert.equal(preview(scope,{...q,demand:1},book).excess,0);
});

test("reviewed March histories match the independent section 05 oracle without writes",()=>{
  for(const [day,k,...expected] of [
    [5,5,5,4,1,0,0,4,0],
    [5,10,7,4,1,2,2,2,0],
    [5,11,7,4,1,2,2,2,0],
    [11,11,7,4,0,3,3,1,0],
  ]){
    const input=query(day,k);
    const data=fixture(input);
    const before=structuredClone(data);
    const out=offlinePreview(input,data);
    assert.deepEqual(out.review,{revision:1,reviewedAt:march(12),retrospective:true});
    const r=out.result;
    assert.equal(r.status,"calculated");
    assert.deepEqual([r.allowance,r.consumed,r.reserved,r.balance,r.covered,r.excess,r.deficit],expected);
    assert.deepEqual(offlinePreview(input,data),out);
    assert.deepEqual(data,before);
    data.rows.reverse();
    assert.deepEqual(offlinePreview(input,data),out);
  }
});

test("withheld sources never reach the calculator or change either evidence side",()=>{
  for(const k of [5,10,11]){
    const input=query(5,k);
    const data=fixture(input);
    const clean=structuredClone(data);
    clean.rows=clean.rows.filter(({event:e})=>e.kind!=="release"&&(k>=10||e.kind!=="amend"));
    assert.equal(reviewedHistory(input,clean)?.events.length,k===5?3:4);
    for(const {event:e} of data.rows){
      if(!clean.rows.some(r=>r.event.id===e.id))e.evidence.text="WITHHELD";
    }
    assert.deepEqual(reviewedHistory(input,data),reviewedHistory(input,clean));
    assert.deepEqual(offlinePreview(input,data),offlinePreview(input,clean));
  }
});

test("unreviewed or inconsistent histories abstain with no quantities or traces",()=>{
  const input=query(11);
  const changes:Record<string,(d:ReturnType<typeof fixture>)=>void>={
    stale:d=>d.attestation.revision--,
    cutoff:d=>d.attestation=fixture(query(5,11)).attestation,
    incomplete:d=>d.attestation.review.complete=false,
    conflict:d=>d.attestation.review.conflicts.push("private"),
    obligation:d=>d.term.obligation="other",
    unit:d=>d.term.unit="hours",
    period:d=>d.term.end=march(20),
    trigger:d=>d.attestation.policy.trigger="count on receipt",
    provenance:d=>d.rows[0].provenance.project="other",
    anchor:d=>d.rows[0].event.evidence.anchor="",
    text:d=>d.rows[0].event.evidence.text="changed",
    quantity:d=>d.rows[2].event.units=NaN,
    missing:d=>d.rows.pop(),
    duplicate:d=>d.rows.push(d.rows[0]),
    repeatedBatch:d=>d.rows[2].provenance.batches[1]="B1",
    replay:d=>{
      const copy=structuredClone(d.rows[2]);
      copy.event.id="new import";
      d.rows.push(copy);
    },
    target:d=>d.rows[4].event.target=used.id,
    overCredit:d=>d.rows[4].event.units=2,
    correction:d=>d.rows[4].event.kind="reverse",
    forgedReview:d=>{
      d.rows[0].event.units=99;
      d.attestation.rows[0].event.units=99;
    },
  };
  for(const [name,change] of Object.entries(changes)){
    const data=fixture(input);
    change(data);
    const {result:r,review}=offlinePreview(input,data);
    assert.equal(review,null,name);
    assert.equal(r.status,"unknown",name);
    assert.deepEqual([r.balance,r.covered,r.excess,r.deficit],[null,null,null,null],name);
    assert.deepEqual([r.supportsExcess,r.challengesExcess,r.conflicts],[[],[],[]],name);
  }
});
