import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validate} from './validate.mjs'
const a={id:'a',revision:'1',startByte:0,endByte:2}, b={...a,id:'b'}
const q={query:'Which term?',k:3,passages:[a,b].map(h=>({...h,text:'é'}))}
const fail={status:'missing',selected:[],reasons:['NEED_BASE']}
const ok={status:'supported',selected:[b,a],reasons:[]}
const t={shortlist:[b,a],proposals:[[b],[b,a]],reviews:[fail,ok],hits:[b,a],reasons:[]}
test('later complete set in ranked order',()=>validate(q,t,t.hits))
test('explicit suppression',()=>validate(q,{...t,reviews:[fail,fail],hits:[],reasons:['MISSING']},[]))
for(const [name,edit] of Object.entries({
  duplicate:{shortlist:[b,b,a]},foreign:{shortlist:[b,{...a,revision:'2'}]},
  reordered:{proposals:[[b],[a,b]]},repeated:{proposals:[[b],[b]]},
  partial:{hits:[b]},skipped:{reviews:[fail]},leak:{reviews:[fail,fail]},
  empty:{proposals:[],reviews:[],hits:[],reasons:['EMPTY']},
  unexplained:{reviews:[{...fail,reasons:[]},ok]},
  bypass:{reviews:[{...ok,selected:[b]},ok]},
  wrongBytes:{shortlist:[b,{...a,endByte:1}]}
})) test(name,()=>assert.throws(()=>validate(q,{...t,...edit},edit.hits??t.hits)))
test('trace mismatch',()=>assert.throws(()=>validate(q,t,[])))
