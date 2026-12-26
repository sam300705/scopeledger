import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {detailed} from './index.mjs'
import {compare} from './compare.mjs'
import {retrieve as previous} from '../../rc3/retrieval/index.mjs'
import {retrieve as current} from '../retrieve.mjs'
const rc3=detailed(previous),rc4=detailed(current)
const paired=compare(rc3,rc4,true) // run after isolation tests
for(const [name,value] of Object.entries({rc3,rc4,paired})) {
  const file=name+'.json', data=JSON.stringify(value)+'\n'
  if(process.argv.includes('--record')) writeFileSync(file,data,{flag:'wx'})
  else assert(data===readFileSync(file,'utf8'),file+' replay mismatch')
}
console.log(rc3.metrics,rc4.metrics,paired.failed)
