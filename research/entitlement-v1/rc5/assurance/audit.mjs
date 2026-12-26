import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {author} from './author.mjs'
import {identity,excluded,withheld} from './canary.mjs'
export const key=identity
const counts=xs=>Object.fromEntries(Object.entries(Object.groupBy(xs,x=>x)).map(([k,v])=>[k,v.length]))
export function audit(rows) {
  const expected=author(),seen=new Set()
  assert.equal(rows.length,expected.length)
  for(const [i,r] of rows.entries()) {
    const {sources,passages,gold,...meta}=r
    const {texts,gold:labels,...original}=expected[i]
    assert.deepEqual(meta,original)
    const q=r.query.normalize('NFC').trim().toLowerCase()
    assert(q && q.isWellFormed() && Buffer.byteLength(r.query)<=512 && !seen.has(q))
    seen.add(q)
    const pool=new Map()
    assert(passages.length<=500 && passages.reduce((sum,p)=>sum+Buffer.byteLength(p.text),0)<=1048576)
    for(const p of passages) {
      const {id,revision,startByte:s,endByte:e,text}=p
      assert.deepEqual(Object.keys(p).sort(),['endByte','id','revision','startByte','text'])
      assert([id,revision].every(v=>typeof v==='string' && /^[A-Za-z0-9_-]{1,64}$/.test(v)))
      assert(!withheld(p) && !text.includes(excluded.text))
      const source=sources[id+'/'+revision]
      assert(source.isWellFormed() && text.isWellFormed())
      const bytes=new TextEncoder().encode(source)
      assert(Number.isSafeInteger(s)&&Number.isSafeInteger(e)&&s>=0&&e>s&&e<=bytes.length)
      assert.equal(new TextDecoder('utf8',{fatal:true}).decode(bytes.slice(s,e)),text)
      pool.set(key(p),text)
    }
    assert.equal(pool.size,passages.length)
    assert.equal(Object.keys(sources).length,pool.size)
    assert.deepEqual([...pool.values()].sort(),texts.sort())
    for(const h of gold) assert.deepEqual(Object.keys(h).sort(),['endByte','id','revision','startByte'])
    assert.deepEqual(gold.map(h=>pool.get(key(h))).sort(),labels.sort())
  }
  const stat={questions:seen.size,domains:new Set(rows.map(r=>r.domain)).size,
    families:counts(rows.map(r=>r.family)),languages:counts(rows.map(r=>r.language)),
    authorship:counts(rows.map(r=>r.origin)),depth:counts(rows.map(r=>r.gold.length)),
    tags:counts(rows.flatMap(r=>r.tags))}
  for(const category of ['temporal amendment','identity role','ambiguous','multiLang']) {
    const match=r=>r.tags.some(t=>category.split(' ').includes(t))
    const group=rows.filter(match)
    stat[category]={total:group.length,negative:group.filter(r=>!r.gold.length).length,multi:group.filter(r=>r.gold.length>1).length}
    assert(group.length>=(category.includes(' ')?200:150))
  }
  assert(stat.questions>=2000 && stat.domains>=20 && Object.keys(stat.families).length>=30)
  assert(stat.depth[0]>=600 && stat.depth[2]+stat.depth[3]>=400 && stat.depth[3]>=100)
  assert(stat.authorship.individual>=250)
  return stat
}
export function corpus(){
  const rows=readFileSync(new URL('cases.jsonl',import.meta.url),'utf8').trimEnd().split('\n').map(x=>JSON.parse(x))
  audit(rows)
  return rows
}
if(import.meta.main) console.log(JSON.stringify(audit(corpus()),null,2))
