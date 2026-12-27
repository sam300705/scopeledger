import type {Query,Hit,Retrieve} from '../rc3/contracts/index.js'
export type {Query,Hit,Retrieve}
export type Inspection =
  | {status:'complete', selected:Hit[], reasons:[]}
  | {status:'insufficient'|'ambiguous', selected:[], reasons:string[]}
export type Inspect = (query:Query, shortlist:Hit[])=>Inspection
export type Trace = (query:Query)=>{
  shortlist:Hit[]
  inspection:Inspection|null
  hits:Hit[]
  reasons:string[]
}
