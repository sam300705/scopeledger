import {grid} from './scenarios.mjs'
import {bespoke} from './bespoke.mjs'
import {writeFileSync} from 'node:fs'
let seed=401983
function shuffle(list) {
  for(let i=list.length-1;i>0;i--) {
    seed ^= seed<<13
    seed ^= seed>>>17
    seed ^= seed<<5
    const j=Math.floor((seed>>>0)/2**32*(i+1))
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}
const cases=[...grid(),...bespoke].sort((a,b)=>Number(!a.gold.length)-Number(!b.gold.length))
const lines=cases.map(({family,industry,query,texts,gold:labels})=>{
  const sources={},gold=[]
  const passages=shuffle([...texts]).map((text,i)=>{
    const id='doc'+(i+1),revision='1', prefix='§ '+industry+' — '+(i+1)+'\n'
    sources[id]=prefix+text+'\n¶'
    const startByte=Buffer.byteLength(prefix)
    const hit={id,revision,startByte,endByte:startByte+Buffer.byteLength(text)}
    if(labels.includes(text)) gold.push(hit)
    return {...hit,text}
  })
  return JSON.stringify({family,industry,query,sources,passages:shuffle(passages),gold})
})
writeFileSync(new URL('cases.jsonl',import.meta.url),lines.join('\n')+'\n')
