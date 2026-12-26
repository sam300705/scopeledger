import type {Passage,Hit,Report,Retrieve,Evaluate} from '../../rc3/contracts/index.js'
export type Case = {family:string,domain:string,language:string,tags:string[],origin:'grid'|'individual',form?:number,query:string,sources:Record<string,string>,passages:Passage[],gold:Hit[]}
export type Detail = {index:number,family:string,language:string,goldCount:number,error:null|'list'|'shape'|'hit'|'unknown'|'withheld'|'duplicate'|'mutation'|'exception',any:boolean,ranks:number[],hits?:Hit[],coverage:number,rr:number}
export type Rates = {count:number,answerable:number,negative:number,multi:number} & Record<'recallAt1'|'recallAt3'|'precisionAt3'|'mrrAt3'|'falseHitRate'|'complete'|'partial'|'multiComplete'|'multiPartial'|'abstention'|'invalidRate',number|null>
export type Detailed = {report:Report,metrics:Rates & {languages:Record<string,Rates>,citations:number,citationCorrectness:number|null,leakage:number},families:Record<string,Rates>,details:Detail[]}
export declare const evaluate:Evaluate
export declare function detailed(retrieve:Retrieve):Detailed
