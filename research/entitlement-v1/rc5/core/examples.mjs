export const day=n=>new Date(Date.UTC(2026,0,n)).toISOString();
export const policy={ledger:'design',unit:'round',currency:null,T:day(20),K:day(20),end:day(31)};
export const scope={tenant:'studio',project:'Atlas',contract:'design'};
export function source(name,lines,n,known=n){
 return {wire:{v:1,id:name,revision:'r1',format:'txt',base64:Buffer.from(lines.join('\n')).toString('base64')},e:day(n),r:day(known)};
}
export const example=()=>[
 source('contract',['Agreement: Atlas','Rule g: Studio may grant round.','Rule c: Studio must consume round if accepted unless cancelled.','Event base: Studio grant 8 round.'],1),
 source('amendment',['Amendment: Atlas extra','Supplements contract@r1','Event additional: Studio grant 2 round.'],4,6),
 source('delivery',['Fact signed: yes.','Fact accepted: yes requires signed.','Fact cancelled: no.','Event used: Studio consume 7 round.'],9),
 source('message',['Message: Mira | 2026-01-11T00:00:00.000Z | I approve one more revision.','Invoice: USD 45.10'],11)
];
