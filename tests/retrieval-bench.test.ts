import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {evaluate,summarize,dataset} from "../bench/metrics";

test("ScopeChangeBench manifest, family splits and evidence references",()=>{
  const raw=readFileSync("bench/scopechangebench.json","utf8");
  assert.equal(createHash("sha256").update(raw).digest("hex"),readFileSync("bench/dataset.sha256","utf8").trim());
  const data=dataset.parse(JSON.parse(raw));
  for(const split of ["train","dev","test"]){
    const cases=data.contracts.filter(c=>c.split===split).flatMap(c=>c.cases);
    assert.equal(new Set(cases.map(c=>c.label)).size,5);
  }
  const broken=structuredClone(data);
  broken.contracts[0].cases[0].gold=["unknown"];
  assert.equal(dataset.safeParse(broken).success,false);
  data.contracts.at(-1)!.clauses[0].text=data.contracts[0].clauses[0].text;
  assert.equal(dataset.safeParse(data).success,false);
});

test("retrieval metrics distinguish partial recall from first relevant rank and missing evidence",()=>{
  assert.deepEqual(evaluate(["A","B"],["A","B"]),{recall1:0.5,recall3:1,mrr:1,ndcg3:1});
  const partial=evaluate(["Z","A"],["A","B"])!;
  assert.equal(partial.mrr,0.5);
  assert.equal(partial.recall3,0.5);
  assert.ok(Math.abs(partial.ndcg3-0.38685)<0.00001);
  assert.equal(evaluate(["A"],[]),null);
  assert.throws(()=>evaluate(["A","A"],["A"]));
  const base={method:"test",family:"sample",id:"one",ms:1};
  const summary=summarize([{...base,gold:["A"],ranked:[]},{...base,gold:[],ranked:[]}]);
  assert.equal(summary.emptyOnMissing,1);
  assert.equal(summary.recall3,0);
});
