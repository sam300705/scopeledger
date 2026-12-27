import {matrix} from '../tests/matrix.mjs'
import {trace,retrieve} from '../retrieval/index.mjs'
import {inspect} from '../retrieval/inspection.mjs'
import {inspect as partner} from '../evidence/index.mjs'
import {shortlist as lexical} from '../retrieval/lexical.mjs'
import {key} from '../../rc6/retrieval/input.mjs'
import assert from 'node:assert/strict'

for(const split of ['development','validation']) {
  const stats={supported:0,unsupported:0,lexicalFull:0,shortlistFull:0,partnerGold:0,
    composedGold:0,exactFinal:0,falseHits:0}
  const failures=[]
  for(const {family,query,gold} of matrix(split)) {
    const before=structuredClone(query)
    const result=trace(query)
    assert.deepEqual(retrieve(query),result.hits)
    assert.deepEqual(trace({...query,passages:query.passages.toReversed()}),result)
    assert.deepEqual(query,before)
    assert.ok(result.inspection)
    assert.deepEqual(result.inspection.selected,result.hits)
    assert.ok(result.hits.every(h=>result.shortlist.some(s=>key(h)===key(s))))
    const covers=hits=>gold.every(id=>hits.some(h=>h.id===id))
    if(gold.length) {
      stats.supported++
      const ideal=query.passages.filter(p=>gold.includes(p.id)).map(({text,...hit})=>hit)
      stats.lexicalFull+=Number(covers(lexical(query)))
      stats.shortlistFull+=Number(covers(result.shortlist))
      stats.partnerGold+=Number(partner(query,ideal).status==='complete')
      stats.composedGold+=Number(inspect(query,ideal).status==='complete')
      if(covers(result.hits)&&result.hits.length===gold.length) stats.exactFinal++
      else failures.push([family,query.query,result.reasons])
    } else {
      stats.unsupported++
      if(result.hits.length) {
        stats.falseHits++
        failures.push([family,query.query,'unsupported return'])
      }
    }
  }
  console.log(JSON.stringify({split,...stats,failures}))
  if(failures.length || stats.supported!==32 || stats.unsupported!==32) process.exitCode=1
}
