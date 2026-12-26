// RC3 public synthetic research protocol 1
export type Input = {v:1,id:string,revision:string,format:'txt'|'pdf'|'docx',base64:string}
export type Block = {index:number,page:number|null,startByte:number,endByte:number,text:string}
export type Document = {v:1,ok:true,id:string,revision:string,rawSha256:string,textSha256:string,text:string,blocks:Block[]}
export type Failure = {v:1,ok:false,reason:'INVALID'|'LIMIT'|'UNSUPPORTED'|'EMPTY'}
export type Ingest = (input:Input)=>Document|Failure
export type Passage = {id:string,revision:string,startByte:number,endByte:number,text:string}
export type Query = {query:string,passages:Passage[],k:number}
export type Hit = Omit<Passage,'text'>
export type Retrieve = (query:Query)=>Hit[]
export type Report = {v:1,queries:number,answerable:number,recallAt3:number,mrrAt3:number,negativeHits:number,invalidHits:number}
export type Evaluate = (retrieve:Retrieve)=>Report
