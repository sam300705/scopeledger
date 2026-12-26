import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
export const key = h => JSON.stringify([h.id,h.revision,h.startByte,h.endByte])
export function audit(rows) {
  const queries = new Set(), counts = new Map()
  for (const {family,query,sources,passages,gold} of rows) {
    assert(query.trim() && query.isWellFormed() && Buffer.byteLength(query)<=512)
    assert(!queries.has(query.normalize('NFC')))
    queries.add(query.normalize('NFC'))
    counts.set(family,(counts.get(family)??0)+1)
    assert.equal(passages.length,6)
    const identities = new Set()
    let bytes = 0
    for (const p of passages) {
      const {id,revision,startByte:s,endByte:e,text} = p
      assert.equal(id,'terms')
      assert(['1','2'].includes(revision))
      const source = new TextEncoder().encode(sources[revision])
      assert(Number.isSafeInteger(s) && Number.isSafeInteger(e) && 0<=s && s<e && e<=source.length)
      assert(text.isWellFormed() && text.length)
      assert.equal(new TextDecoder('utf8',{fatal:true}).decode(source.slice(s,e)),text)
      bytes += e-s
      identities.add(key(p))
    }
    assert(bytes<=1048576)
    assert.equal(identities.size,6)
    assert.equal(gold.length, ['absent','unrelated'].includes(family)?0:family==='joint'?2:1)
    assert.equal(new Set(gold.map(key)).size,gold.length)
    for (const h of gold) assert(identities.has(key(h)))
  }
  assert.equal(counts.size,11)
  for (const f of 'literal paraphrase roles exception amendment dates amounts unicode joint absent unrelated'.split(' '))
    assert.equal(counts.get(f),30)
}
export function corpus() {
  const rows = readFileSync(new URL('./cases.jsonl',import.meta.url),'utf8').trimEnd().split('\n').map(s=>JSON.parse(s))
  audit(rows)
  return rows
}
if (import.meta.main) console.log(corpus().length,'queries audited')
