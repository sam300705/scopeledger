import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {grid} from './scenarios.mjs'
import {bespoke} from './bespoke.mjs'
export const key=h=>JSON.stringify([h.id,h.revision,h.startByte,h.endByte])
export function audit(rows) {
  const authored=new Map([...grid(),...bespoke].map(r=>[r.query,r]))
  assert.equal(rows.length,716)
  assert.equal(rows.filter(r=>r.gold.length===0).length,192)
  assert.equal(rows.filter(r=>r.gold.length>1).length,130)
  assert.equal(new Set(rows.map(r=>r.family)).size,19)
  const seen=new Set()
  for(const {family,industry,query,sources,passages,gold} of rows) {
    const original=authored.get(query)
    assert(query.trim() && query.isWellFormed() && Buffer.byteLength(query)<=512)
    seen.add(query.normalize('NFC').toLowerCase())
    assert.equal(original.family,family)
    assert.equal(original.industry,industry)
    assert(passages.length<=500 && passages.reduce((n,p)=>n+Buffer.byteLength(p.text),0)<=1048576)
    const pool=new Map()
    for(const {id,revision,startByte:s,endByte:e,text} of passages) {
      assert(/^doc[1-9][0-9]{0,2}$/.test(id) && revision==='1')
      const bytes=new TextEncoder().encode(sources[id])
      assert(Number.isSafeInteger(s)&&Number.isSafeInteger(e)&&s>=0&&e>s&&e<=bytes.length)
      assert(text.isWellFormed() && text.length)
      assert.equal(new TextDecoder('utf8',{fatal:true}).decode(bytes.slice(s,e)),text)
      pool.set(key({id,revision,startByte:s,endByte:e}),text)
    }
    assert.equal(pool.size,passages.length)
    assert.deepEqual([...pool.values()].sort(),[...original.texts].sort())
    assert.deepEqual(gold.map(h=>pool.get(key(h))).sort(),[...original.gold].sort())
  }
  assert.equal(seen.size,716)
}
export function corpus() {
  const rows=readFileSync(new URL('cases.jsonl',import.meta.url),'utf8').trimEnd().split('\n').map(s=>JSON.parse(s))
  audit(rows)
  return rows
}
if(import.meta.main) console.log(corpus().length,'audited')
