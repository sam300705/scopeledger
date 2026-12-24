import {resolveV2} from '../../v2/resolve.mjs'
import {runV2,score} from './index.mjs'
import {catalog} from './catalog.mjs'
import {bases,transform,names} from './properties.mjs'
const [id,n]=process.argv.slice(2)
if(!id)console.log(JSON.stringify(runV2(resolveV2),null,2))
else if(names.includes(id)){
 const {x}=Array.from(bases()).find(t=>t.i===Number(n))
 const y=transform(x,id).x
 console.log(JSON.stringify([x,y].map(t=>resolveV2(t.a,()=>t.env)),null,2))
}else{
 const c=catalog.find(c=>c.id===id)
 const x=c.build()
 console.log(JSON.stringify({row:score(resolveV2,c),decision:resolveV2(x.a,()=>{if(x.throws)throw Error('CANARY');return x.env})},null,2))
}
