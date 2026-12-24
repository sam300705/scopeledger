// Proposed accounting-2 interface. UTC instants and integer domains checked at runtime.
export type Time = string
export type Unit = 'round'|'hour'|'minute'|'day'|'minor'
type Scope = {ledger:string,unit:Unit,currency:string|null}
export type Policy = Scope & {
  version:'accounting-2', revision:string, order:'fifo'|'fefo'|'explicit',
  expiry:'expire'|'capped',cross:'honor'|'releaseOnly'|'block',undo:boolean
}
type Source = {source:string,revision:string}
export type Act2 = Scope & Source & {
  id:string,key:string,seq:number,n:number,at:Time,known:Time
} & (
  {kind:'grant',end:Time,carry:null|{cap:number,end:Time}} |
  {kind:'amend',target:string} |
  {kind:'reserve'|'consume',owner:string,grants:null|string[]} |
  {kind:'reverse'|'release'|'convert'|'undoConversion',owner:string,target:string}
)
export type Query = {T:Time,K:Time,review:null|{
  T:Time,K:Time,ledger:string,revision:string,recorded:Time,complete:boolean,
  permitted:boolean,sources:Source[]
}}
type Balance = {G:number,A:number,H:number,C:number,X:number}
type Lot = {grant:string,n:number}
type Step = Balance & {id:string,at:Time} & (
  {kind:'expiry',lost:number,carried:number} |
  {kind:Act2['kind'],target:string|null,n:number,lots:Lot[]}
)
type Bucket = Source & Balance & {id:string,start:Time,end:Time,original:number,
  principal:number,closed:boolean,out:number}
type Position = {id:string,owner:string,target:string|null,
  kind:'reserve'|'consume'|'convert',parts:Lot[]}
type State = {totals:Balance,buckets:Bucket[],positions:Position[]}
type Blocked = {ok:false,reason:string}
export type Projection = Blocked | (State & {ok:true,steps:Step[]})
declare const brand:unique symbol
export type Token = Readonly<{version:'accounting-2',revision:string,T:Time,[brand]:true}>
export type Snapshot = Blocked | {ok:true,token:Token}
export type Explanation = {status:'blocked'} | {status:'reconciled',views:Array<State & {
  T:Time,K:Time,unit:Unit,currency:string|null,summary:string,
  timeline:Array<Step & {before:Balance}>,edges:Array<[string,string,string]>
}>}
