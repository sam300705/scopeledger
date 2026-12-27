import type {Query,Hit,Retrieve} from '../rc3/contracts/index.js'
export type {Query,Hit,Retrieve}
export type Proposal = Hit[] // one to three citations, in shortlist order
export type Review =
  | {status:'supported', selected:Proposal, reasons:[]}
  | {status:'missing'|'conflict'|'ambiguous'|'unparsed', selected:[], reasons:string[]}
export type Inspect = (query:Query, proposed:Proposal)=>Review
export type Trace = (query:Query)=>{
  shortlist:Hit[]
  proposals:Proposal[]
  reviews:Review[]
  hits:Hit[]
  reasons:string[]
}
