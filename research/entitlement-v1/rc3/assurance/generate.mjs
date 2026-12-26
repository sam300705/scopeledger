import { families } from './families.mjs'
import { writeFileSync } from 'node:fs'

const parties = ['Amber','Birch','Cobalt','Delta','Eider']
const goods = ['lamps','mats','chairs','screens','desks','tiles']
let state = 73129
function shuffle(rows) {
  for (let i = rows.length - 1; i > 0; i--) {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0
    const j = Math.floor(state / 2**32 * (i + 1))
    ;[rows[i],rows[j]] = [rows[j],rows[i]]
  }
  return rows
}

const cases = []
for (const family of Object.keys(families(...Array(4).fill('')))) {
  for (const [i,a] of parties.entries()) for (const [j,item] of goods.entries()) {
    const [query, support, rest] = families(a, parties[(i+1)%5], item, goods[(j+1)%6])[family]
    const sources = {'1':'§ Terms — 甲'}
    const passages = [], gold = []
    // Source ordering is independent of the presented ranking.
    for (const text of shuffle([...support,...rest])) {
      const revision = text.startsWith('Revision 2') ? '2' : '1'
      sources[revision] = (sources[revision] ?? '§ Terms — 乙') + '\n'
      const startByte = Buffer.byteLength(sources[revision])
      sources[revision] += text
      const hit = {id:'terms', revision, startByte, endByte:Buffer.byteLength(sources[revision])}
      passages.push({...hit,text})
      if (support.includes(text)) gold.push(hit)
    }
    cases.push({family,query,sources,passages:shuffle(passages),gold})
  }
}
writeFileSync(new URL('./cases.jsonl',import.meta.url), cases.map(c=>JSON.stringify(c)+'\n').join(''))
