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
