import {execFileSync} from 'node:child_process';
import {open} from '../core/store.mjs';
import {binding,decide} from '../core/decision.mjs';
export const scope={tenant:'studio',project:'Atlas',contract:'editing'};
export const start='2026-03-01T00:00:00.000Z',later='2026-03-18T00:00:00.000Z';
export const config={scope:{...scope,client:'buyer',revision:'r1',obligation:'brochure',service:'editing',
 unit:'revision-round',currency:null,start,endExclusive:'2026-04-01T00:00:00.000Z'},
 T:'2026-03-20T12:00:00.000Z',K:later,policy:{version:'accounting-2',ledger:'editing',unit:'round',currency:null,
 order:'fifo',expiry:'expire',cross:'honor',undo:false,revision:'r1'}};
export const terms=['One unit equals one round.','All listed terms apply.','Inventory complete.',
 'Allow R grant 8 rounds.','Allow R reserve 4 rounds.','Allow R consume 3 rounds.',
 'Record R grant 8 rounds as g on 2026-03-02.','Record R reserve 2 rounds as h on 2026-03-03.',
 'Record R consume 3 rounds as d on 2026-03-04.'];
export function input(lines=terms,format='txt',id='terms'){
 const base64=format==='txt'?Buffer.from(lines.join('\n')).toString('base64'):
 execFileSync('python3',['-B','-c',`import sys,json,base64
sys.path.insert(0,'ingestion')
from fixtures import pdf,docx,para
lines=json.load(sys.stdin)
data=pdf(lines) if sys.argv[1]=='pdf' else docx(''.join(map(para,lines)))
print(base64.b64encode(data).decode())`,format],{input:JSON.stringify(lines),encoding:'utf8'}).trim();
 return {v:1,id,format,revision:'r1',base64};
}
export function sample(lines=terms,extra=[],format='txt',cfg=config){
 const db=open(':memory:',scope,()=>({...scope,epoch:1,allowed:true,editor:true}));
 try{
   db.publish(input(lines,format),start,start,0);
   extra.forEach(([id,rows],i)=>db.publish(input(rows,'txt',id),start,later,i+1));
   const token=db.approve(cfg.T,cfg.K,binding(cfg),1+extra.length);
   return decide(db,cfg,token,5);
 }finally{db.close();}
}
