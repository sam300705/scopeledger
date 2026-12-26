import { mkdtempSync,readFileSync,writeFileSync,copyFileSync,rmSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'

const variants=[
  ['admit wrong hit prototype','![Object.prototype,null].includes(Object.getPrototypeOf(h))','false'],
  ['admit result subclass','Object.getPrototypeOf(hits)!==Array.prototype','false'],
  ['admit hidden field','return d?.enumerable','return d'],
  ['allow fractional','Number.isSafeInteger(d.value)','true'],
  ['allow numeric ID',"typeof d.value==='string'",'true'],
  ['ignore list keys','Reflect.ownKeys(hits).length!==hits.length+1','false'],
  ['allow hit proxy','types.isProxy(h)','false'],
  ['delete trap','deleteProperty:deny','deleteProperty:Reflect.deleteProperty'],
  ['definition trap','defineProperty:deny','defineProperty:Reflect.defineProperty'],
  ['prototype trap','setPrototypeOf:deny','setPrototypeOf:Reflect.setPrototypeOf'],
  ['freeze trap','preventExtensions:deny','preventExtensions:Reflect.preventExtensions'],
  ['skip deep guard','obj[k]=guard(obj[k],mark)','obj[k]=obj[k]'],
  ['lose withheld classification','withheld(d.value)','false'],
  ['abstain on hits','!r.error && !r.any','!r.error && r.any'],
  ['partial subset','mean(multi,partial)','mean(a,partial)'],
  ['last gold','1/ranks[0]','1/ranks.at(-1)'],
  ['all first','ranks.push(i+1)','ranks.push(1)'],
  ['throw earns credit','error,any,coverage:0','error,any,coverage:1'],
  ['credit errors in rr','coverage:0,rr:0','coverage:0,rr:1'],
  ['return labels','hits:structuredClone(hits)','hits:structuredClone(gold)'],
  ['fail empty','hits.length>3','!hits.length || hits.length>3'],
  ['ignore third','i<hits.length','i<Math.min(2,hits.length)'],
  ['skip first','let i=0','let i=1'],
  ['credit all','targets.has(id)','true'],
  ['at one whole','1/r.goldCount:0','1/r.goldCount:1'],
  ['wrong MRR cohort','mean(a,r=>r.rr)','mean(rows,r=>r.rr)'],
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
const checks=[
 ['recall threshold','<0.90','<0.89'],['gain margin','+0.05','+0.04'],
 ['rr threshold','mrrAt3<0.80','mrrAt3<0.79'],['multi threshold','multiComplete<0.80','multiComplete<0.79'],
 ['false tolerance','>0.05','>0.06'],['invalid tolerance','invalidRate!==0','invalidRate>0.1'],
 ['replay condition','!stable','false'],['ignore leak','m.leakage!==0','false'],
 ['ignore exposure','!isolated','false'],['family loss','-0.10','-0.11'],['family rise','+0.10','+0.11']
]
const dir=mkdtempSync('./.mutants-')
const survivors=[]
try {
  for(const name of ['audit','author','canary','design','core.test','index','gate'])
    copyFileSync(name+'.mjs',dir+'/'+name+'.mjs')
  for(const [file,group] of [['index.mjs',variants],['gate.mjs',checks]]) {
    const source=readFileSync(file,'utf8')
    for(const [name,from,to] of group) {
      assert.equal(source.split(from).length,2,from)
      writeFileSync(dir+'/'+file,source.replace(from,to))
      const run=spawnSync(process.execPath,['--test','--test-reporter=spec','core.test.mjs'],
        {cwd:dir,encoding:'utf8',timeout:15000})
      assert.match(run.stdout,/tests 31\b/)
      if(run.status===0) survivors.push(name)
      else {
        assert.equal(run.status,1)
        assert.match(run.stdout,/AssertionError/)
      }
    }
    writeFileSync(dir+'/'+file,source)
  }
} finally {rmSync(dir,{recursive:true,force:true})}
console.log({mutants:variants.length+checks.length,survivors})
assert.deepEqual(survivors,[])
