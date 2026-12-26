import {rank} from './index.mjs';
const texts=['The editor grants 4 revisions.','Payment is due Friday.','A signer must approve cancellation.',
 'We prohibit delegation.','The allowance expires in June.','Hold 2 rounds.','Release remaining rounds.','Notify the client by Friday.'];
const passages=texts.map((text,i)=>({id:'s'+i,revision:'r1',text,startByte:0,endByte:Buffer.byteLength(text)}));
const probes=[['four edits',0],['payment deadline',1],['termination signature',2],['ban delegation',3],['expiration June',4],
 ['earmark two',5],['unlock remaining',6],['notice client',7],['delivery of medical supplies',-1],['travel insurance',-1],['vehicle repair',-1]];
for(const mode of ['lexical','glossary','fusion']){
 const first=probes.map(([query])=>rank({query,k:3,passages},mode)[0]?.id??null);
 console.log(JSON.stringify({mode,first,positiveTop1:first.filter((v,i)=>v==='s'+probes[i][1]).length,negativeHits:first.slice(8).filter(Boolean).length}));
}
