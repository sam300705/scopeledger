import type {Access,Decision,Dated,Ref,Action} from '../../contracts/index.js'
import type {Envelope} from '../../v2/index.js'
type Term = Dated & {verified:true,proof:Ref[]}
export type Principal = Term & {party:string,untilExclusive:string}
export type Quorum = Term & {action:Action,actorParty:string,signingParty:string,minimum:number,threshold:number}
export type Joint = {version:3,base:Envelope,principals:Principal[],quorums:Quorum[]}
export type ResolveJoint = (access:Access,load:()=>Joint)=>Decision
