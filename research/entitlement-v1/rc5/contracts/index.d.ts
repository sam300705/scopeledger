import type {Document, Retrieve, Evaluate} from '../../rc3/contracts/index.js'
export type {Retrieve, Evaluate}
export type GraphRequest = {
  version:'rc5.knowledge.1'
  documents:{document:Document,effectiveAt:string,recordedAt:string}[]
  T:string
  K:string
}
export type Citation = {
  sourceId:string
  revision:string
  startByte:number
  endByte:number
  quote:string
}
type Evidence = {id:string,kind:string,citations:Citation[]}
export type Node = Evidence & {attributes:Record<string,unknown>}
export type Edge = Evidence & {from:string,to:string,attributes?:Record<string,unknown>}
export type GraphResponse =
 | {version:'rc5.knowledge.1',ok:true,authority:false,nodes:Node[],edges:Edge[],warnings:unknown[]}
 | {version:'rc5.knowledge.1',ok:false,reason:string}
