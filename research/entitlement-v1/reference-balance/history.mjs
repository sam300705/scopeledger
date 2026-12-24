import {admit} from './admission.mjs';
import {project} from './index.mjs';
import {scopeValid,sameScope,utc,safe} from './shape.mjs';

// Research-only. Caller supplies scope-bound completeness and permission
// for this exact visible snapshot. Never receives hidden evidence text as proof.
export function reconstruct(events, query) {
  const {T,K,scope,demand,review} = query ?? {};
  const blocked = {ok:false,reason:'UNRESOLVED'};
  if (!Array.isArray(events) || !utc(T) || !utc(K) || !scopeValid(scope) ||
      T<scope.start || T>=scope.endExclusive || !safe(demand) || demand<=0 ||
      review?.complete!==true || review.permitted!==true ||
      review.T!==T || review.K!==K || !scopeValid(review.scope) ||
      !sameScope(scope,review.scope) || !utc(review.recordedAt) || review.recordedAt>K)
    return blocked;
  const visible = [];
  for (const e of events) {
    if (!utc(e?.recordedAt)) return blocked;
    if (e.recordedAt>K) continue;
    if (!utc(e.effectiveAt)) return blocked;
    if (e.effectiveAt<=T) visible.push(e);
  }
  const accepted = admit(scope,visible);
  if (!accepted.ok) return blocked;
  const result = project(accepted.events);
  if (!result.ok) return blocked;
  const available = result.steps.at(-1).available;
  const covered = Math.min(demand,available);
  return Object.freeze({ok:true,T,K,steps:result.steps,
    amounts:Object.freeze({available,covered,excessForReview:demand-covered})});
}
