// Erratum 2.0.1. Keep the original call intact and remove only its stale proof source.
import assert from 'node:assert/strict'
import {catalog} from './catalog.mjs'
import {score} from './index.mjs'
import {resolveV2} from '../../v2/resolve.mjs'
const original=catalog.find(c=>c.id==='survival-valid-three-level')
const corrected={...original,id:original.id+'-erratum1',build(){
 const x=original.build()
 const duplicates=x.p.sources.filter(s=>s.id==='term0')
 assert.deepEqual(duplicates.map(s=>s.text),['Public survival § term0','Public cap § term0'])
 x.p.sources=x.p.sources.filter(s=>s!==duplicates[0])
 return x
}}
console.log(JSON.stringify([original,corrected].map(c=>score(resolveV2,c)),null,2))
