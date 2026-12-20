import type {Event,History,Query,Scope} from "./preview";

export const scope:Scope={workspace:"fictional",project:"brochure",baseline:"signed-v1",
  obligation:"revision-clause",unit:"revision-round",period:"2026-03"};
const march=(day:number)=>new Date(Date.UTC(2026,2,day)).toISOString();
export function example(q:Query):History{
  function event(id:string,kind:Event["kind"],units:number,day:number,recorded:number,text:string,target?:string):Event{
    return {...scope,id,kind,units,effective:march(day),recorded:march(recorded),target,
      evidence:{source:"Fictional project file",anchor:id,text}};
  }
  return {
    term:{...scope,start:march(1),end:march(32),reviewed:march(1),
      rule:"One consolidated client feedback batch per revision round. Warranty defects are separate."},
    review:{effective:q.effective,known:q.known,complete:true,conflicts:[]},
    events:[
      event("Agreement §4","grant",5,1,1,"Five revision rounds in March."),
      event("Amendment §1","amend",2,1,10,"Two more rounds effective March 1."),
      event("Delivery log 4","consume",4,3,3,"Four feedback batches completed."),
      event("Hold 5","reserve",1,4,4,"One additional round held."),
      event("Cancellation 5","release",1,11,11,"The client withdrew the held batch.","Hold 5"),
    ],
  };
}
