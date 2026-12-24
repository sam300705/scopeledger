export const at=d=>new Date(Date.UTC(2026,0,d)).toISOString();
export const config={version:'accounting-2',ledger:'demo',unit:'round',currency:null,
  order:'fifo',expiry:'expire',cross:'honor',undo:false,revision:'r1'};
export function event(seq,kind,n,extra={}){
  const fields=kind==='grant'?{end:at(32),carry:null}:kind==='amend'?{}:
    {owner:'A',...(['reserve','consume'].includes(kind)?{grants:null}:{})};
  return {id:'e'+seq,key:'k'+seq,seq,kind,n,at:at(1),known:at(1),source:'s'+seq,
    ledger:'demo',unit:'round',currency:null,revision:'r1',...fields,...extra};
}
export const pair=()=>[event(1,'grant',3),event(2,'grant',5,{end:at(10)})];
export const carry=()=>event(1,'grant',8,{end:at(5),carry:{cap:3,end:at(10)}});
export const mixed=()=>[...pair(),event(3,'reserve',7),event(4,'release',2,{target:'e3'}),
  event(5,'convert',3,{target:'e3'}),event(6,'convert',1,{target:'e3'}),
  event(7,'release',1,{target:'e3'})];
