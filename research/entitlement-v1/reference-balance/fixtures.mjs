export const scope = Object.freeze({tenant:'t',client:'c',project:'p',contract:'demo',
  revision:'r1',obligation:'editing',service:'brochure',unit:'round',currency:null,
  start:'2026-03-01T00:00:00.000Z',endExclusive:'2026-04-01T00:00:00.000Z'});
export const day = (n,ms=0) => new Date(Date.UTC(2026,2,n)+ms).toISOString();
export function act(i,action,units,target) {
  return {id:'e'+i,key:'k'+i,scope,actor:'R',action,units,sequence:i,
    effectiveAt:scope.start,recordedAt:scope.start,verified:true,
    target:target==null ? null : 'e'+target,coSigners:[],
    evidence:[{sourceId:'s'+i,revision:'r1',startByte:0,endByte:1,quote:'x'}]};
}
export const events = rows => rows.map((args,i)=>act(i+1,...args));
