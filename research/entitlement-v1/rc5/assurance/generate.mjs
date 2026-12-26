import {author} from './author.mjs'
import {random} from './design.mjs'
import {writeFileSync} from 'node:fs'
const roll=random()
function shuffle(xs) {
  for(let i=xs.length-1;i>0;i--) {
    const j=Math.floor(roll()*(i+1))
    ;[xs[i],xs[j]]=[xs[j],xs[i]]
  }
  return xs
}
const rows=author().map(({texts,gold:targets,...meta})=>{
  const sources={},gold=[]
  const passages=shuffle([...texts]).map((text,i)=>{
    let id='file'+(i+1),revision='1'
    if(['override','allowance','retro'].includes(meta.family) && (text===texts[0] || text===texts[meta.family==='allowance'?2:1])) {
      id='schedule'
      revision=meta.family==='allowance'?(text===texts[0]?'3':'2'):(text===texts[0]?'2':'1')
    }
    const prefix='§ '+meta.domain+' • '+(i+1)+'\n'
    sources[id+'/'+revision]=prefix+text+'\n—'
    const startByte=Buffer.byteLength(prefix)
    const h={id,revision,startByte,endByte:startByte+Buffer.byteLength(text)}
    if(targets.includes(text)) gold.push(h)
    return {...h,text}
  })
  return {...meta,sources,passages:shuffle(passages),gold}
})
writeFileSync(new URL('cases.jsonl',import.meta.url),rows.map(r=>JSON.stringify(r)+'\n').join(''))
