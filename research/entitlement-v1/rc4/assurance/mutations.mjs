import { mkdtempSync,readFileSync,writeFileSync,copyFileSync,rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'

const variants=[
  ['top one binary','1/r.goldCount:0','1:0'],
  ['precision cutoff','r.ranks.length/3','r.ranks.length/2'],
  ['multi selection','r.goldCount>1','r.goldCount>=1'],
  ['full threshold','r.coverage===1','r.coverage>=0.5'],
  ['partial threshold','r.coverage<1','r.coverage<=1'],
  ['false denominator','mean(n,r=>r.any)','mean(rows,r=>!!r.any)'],
  ['invalid denominator','mean(rows,r=>!!r.error)','mean(a,r=>!!r.error)'],
  ['empty subgroup','/rows.length:null','/rows.length:0'],
  ['wrong subgroup','mean(multi,complete)','mean(a,complete)'],
  ['omit raw hits','hits:structuredClone(hits)','hits:[]'],
  ['miss top-1','r.ranks[0]===1','r.ranks[0]===2'],
  ['rank at zero','ranks.push(i+1)','ranks.push(i)'],
  ['drop negative lists','any = hits.length>0','any = false'],
  ['disable eligibility','targets.has(id)','false'],
  ['ignore duplicates','seen.has(id)','false'],
  ['trust unknown','!pool.has(id)','false'],
  ['allow extra fields','Reflect.ownKeys(h).length !== 4','false'],
  ['allow top four','hits.length>3','hits.length>4'],
  ['ignore caught changes','if (changed)','if (false)'],
  ['exceptions valid',"bad(changed?'mutation':'exception')","bad(null)"],
  ['drop invalid count','invalidHits++','invalidHits+=0'],
  ['drop negative count','negativeHits++','negativeHits+=0'],
  ['wrong denominator','recall/answerable','recall/results.length'],
  ['ignore partial','ranks.length/gold.length','Number(ranks.length>0)'],
  ['rank shift','1/ranks[0]','1/(ranks[0]+1)'],
  ['wrong k','k:3','k:2'],
  ['leak labels','{query,passages:structuredClone','{query,gold,passages:structuredClone'],
  ['accept proxy','types.isProxy(hits)','false'],
  ['round mrr','rr/answerable','Math.round(rr/answerable)']
]
const source=readFileSync('index.mjs','utf8')
const dir=mkdtempSync('./.mutants-')
const survivors=[]
try {
  for (const f of ['diagnostic.test.mjs','freeze.test.mjs','cases.jsonl','audit.mjs','scenarios.mjs','bespoke.mjs','compare.mjs']) copyFileSync(f,dir+'/'+f)
  for (const [name,from,to] of variants) {
    assert.equal(source.split(from).length,2,from)
    writeFileSync(dir+'/index.mjs',source.replace(from,to))
    const run=spawnSync(process.execPath,['--test','--test-reporter=spec','freeze.test.mjs','diagnostic.test.mjs'],
      {cwd:dir,encoding:'utf8',timeout:15000})
    assert.match(run.stdout,/tests 24\b/)
    if (run.status===0) survivors.push(name)
    else {
      assert.equal(run.status,1)
      assert.match(run.stdout,/AssertionError/)
    }
  }
} finally { rmSync(dir,{recursive:true,force:true}) }
console.log({mutants:variants.length,survivors})
assert.deepEqual(survivors,[])
