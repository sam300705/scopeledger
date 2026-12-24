import {reconstruct} from './history.mjs';
import {sameScope} from './shape.mjs';

const blocked = Object.freeze({status:'blocked'});

// Rebuild totals by action class and residual by principal, separately from
// the projector. Only join back to acts that are visible at this exact pair.
export function timeline(events,query) {
  const snapshot=reconstruct(events,query);
  if(!snapshot.ok) return blocked;
  const {T,K,steps,amounts}=snapshot;
  const visible=new Map();
  for(const e of events){
    if(e.recordedAt<=K && e.effectiveAt<=T) visible.set(e.id,e);
  }
  const totals={grant:0n,amend:0n,reserve:0n,release:0n,convert:0n,consume:0n,reverse:0n};
  const residuals=new Map(), points=[];
  for(const step of steps){
    const {action,units,target,effectiveAt,recordedAt}=visible.get(step.event);
    const quantity=BigInt(units);
    totals[action]+=quantity;
    let remaining=null;
    if(action==='reserve' || action==='consume'){
      residuals.set(step.event,quantity);
      remaining=units;
    } else if(target!==null) {
      const principal=residuals.get(target);
      if(principal===undefined || principal<quantity) return blocked;
      residuals.set(target,principal-quantity);
      remaining=Number(principal-quantity);
    }
    const g=totals.grant+totals.amend;
    const h=totals.reserve-totals.release-totals.convert;
    const c=totals.consume+totals.convert-totals.reverse;
    if(g!==BigInt(step.granted) || h!==BigInt(step.held) ||
       c!==BigInt(step.consumed) || g-h-c!==BigInt(step.available)) return blocked;
    points.push(Object.freeze({...step,action,units,target,remaining,effectiveAt,recordedAt}));
  }
  return Object.freeze({status:'reconciled',T,K,unit:query.scope.unit,currency:query.scope.currency,
    amounts,points:Object.freeze(points)});
}

export function compare(events,left,right) {
  const before=timeline(events,left);
  if(before===blocked) return blocked;
  const after=timeline(events,right);
  if(after===blocked || !sameScope(left.scope,right.scope) || left.demand!==right.demand)
    return blocked;
  return Object.freeze({status:'reconciled',before,after,
    availableChange:after.amounts.available-before.amounts.available});
}
