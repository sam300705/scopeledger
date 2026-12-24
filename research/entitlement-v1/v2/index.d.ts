import type {Access, Packet, Dated, Ref, Decision, Action} from '../contracts/index.js'
type Base = Dated & {verified: true, proof: Ref[]}
export type Clause = Base & (
  {kind:'cap', actor:string, action:Action, maximum:number} |
  {kind:'approval', actor:string, action:Action, signer:string, threshold:number} |
  {kind:'survival', child:string, withdrawal:string} |
  {kind:'continuity', mandate:string, priorRevision:string} |
  {kind:'priority', displaced:string, controlling:string}
)
export type Envelope = {version:2, packet:Packet, clauses:Clause[]}
export type ResolveV2 = (access:Access,load:()=>Envelope)=>Decision
