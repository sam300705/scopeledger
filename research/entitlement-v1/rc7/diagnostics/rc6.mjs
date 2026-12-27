// Historical, exposed cases only. Never feed labels to trace or retrieve.
import {readFileSync} from 'node:fs'
import {trace,retrieve} from '../retrieval/index.mjs'
import {key} from '../../rc6/retrieval/input.mjs'
import assert from 'node:assert/strict'
const load=name=>JSON.parse(readFileSync(new URL('../../rc6/assurance/'+name+'.json',import.meta.url)))
const queries=load('queries'), labels=load('labels')
const result={requests:queries.length,inspected:0,answerable:0,completeShortlist:0,recall:0,
  multi:0,completeMulti:0,unsupported:0,falseHits:0,reasons:{}}
for(const [i,q] of queries.entries()) {
  const t=trace(q)
  assert.deepEqual(retrieve(q),t.hits)
  if(t.inspection) result.inspected++
  for(const code of t.reasons) result.reasons[code]=(result.reasons[code]??0)+1
  const sets=labels[i].sets.map(set=>set.map(key))
  const complete=hits=>sets.some(set=>set.every(k=>hits.map(key).includes(k)))
  if(!sets.length) {
    result.unsupported++
    if(t.hits.length) result.falseHits++
    continue
  }
  result.answerable++
  if(complete(t.shortlist)) result.completeShortlist++
  if(t.hits.some(h=>sets.flat().includes(key(h)))) result.recall++
  if(sets.every(set=>set.length>1)) {
    result.multi++
    if(complete(t.hits)) result.completeMulti++
  }
}
console.log(JSON.stringify(result,null,2))
