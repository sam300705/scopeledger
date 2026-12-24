import {setup,mandate,day,cap,approval} from './fixtures.mjs'
import {resolveV2} from '../../v2/resolve.mjs'
for(const name of ['control','invalid-root','no-priority','missing-notice','received-later','cap-only','cap-opposition','approval-opposition']){
 const x=setup(name.includes('notice')||name==='received-later'?'survival':name.startsWith('cap')?'cap':name.startsWith('approval')?'approval':'priority')
 if(x.ban){
  mandate(x.p,'grant',{id:'alternate'})
  if(name!=='control')x.m.issuer='notROOT'
  if(name==='no-priority')x.env.clauses=[]
 }else if(x.w){
  x.w.notice='required'
  if(name==='received-later')x.w.receivedAt=day(6)
 }else{
  if(x.c.kind==='cap')x.c.maximum=7
  else x.e.coSigners=[]
  if(name.endsWith('opposition'))mandate(x.p,'grant',{id:'bar',effect:'deny',controlling:true})
 }
 const d=resolveV2(x.a,()=>x.env)
 console.log(JSON.stringify({name,outcome:d.outcome,amounts:d.amounts,reason:d.reason,findings:d.findings.map(f=>f.reason)}))
}
