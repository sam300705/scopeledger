import {admit} from './admission.mjs';
import {project} from './index.mjs';
import {safe} from './shape.mjs';

// One synchronous publication point. Versions count unique committed events.
export function stream(scope) {
  const dimension = structuredClone(scope);
  let state = {events:[],receipts:new Map(),replay:null};
  function read() {
    return {version:state.events.length,replay:state.replay};
  }
  function append(expected,event,abort=false) {
    const reject = reason => ({ok:false,reason});
    if (!safe(expected) || expected<0) return reject('VERSION');
    const copy = structuredClone(event);
    const next = admit(dimension,[...state.events,copy]);
    if (!next.ok) return reject('ADMISSION');
    const prior = state.receipts.get(copy.id);
    if (prior) return prior;
    if (expected!==state.events.length) return reject('STALE');
    const replay = project(next.events);
    if (!replay.ok) return replay;
    const receipt = Object.freeze({ok:true,event:copy.id,version:next.events.length});
    const receipts = new Map(state.receipts).set(copy.id,receipt);
    if (abort) return reject('ABORT');
    state = {events:next.events,receipts,replay};
    return receipt;
  }
  return {read,append};
}
