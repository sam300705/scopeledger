export type Passage = {id:string; text:string};
export type Score = {id:string; score:number};
export type Hit = Score & {keyword:number|null; semantic:number|null};
export const algorithm = "bm25-minilm-rrf-v1";
export const settings = {k1:1.2, b:0.75, floor:0.24, k:60, depth:20};
const stop=new Set("a an and are as at be by can could do for from i in is it of on or our please shall should that the this to we will with would you".split(" "));
export function tokens(text:string) {
  return (text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]).filter(t=>!stop.has(t));
}
export function order<T extends Score>(rows:T[]) {
  return rows.sort((a,b)=>b.score-a.score || (a.id<b.id?-1:a.id>b.id?1:0));
}
export function bm25(passages:Passage[],query:string):Score[] {
  const terms=new Set(tokens(query));
  if(!terms.size||!passages.length)return [];
  const df=new Map<string,number>();
  const docs=passages.map(({id,text})=>{
    const words=tokens(text);
    const tf=new Map<string,number>();
    for(const word of words) if(terms.has(word)) tf.set(word,(tf.get(word)??0)+1);
    for(const word of tf.keys())df.set(word,(df.get(word)??0)+1);
    return {id,tf,length:words.length};
  });
  const avg=docs.reduce((n,d)=>n+d.length,0)/docs.length||1;
  const {k1,b}=settings;
  return order(docs.map(({id,tf,length})=>{
    let score=0;
    for(const [word,freq] of tf){
      const count=df.get(word)!;
      const idf=Math.log(1+(docs.length-count+0.5)/(count+0.5));
      score+=idf*freq*(k1+1)/(freq+k1*(1-b+b*length/avg));
    }
    return {id,score};
  }).filter(row=>row.score>0));
}

// Each list contributes at most once per clause. Break exact ties by immutable clause ID.
export function fuse(keyword:Score[],semantic:Score[]):Hit[] {
  const hits=new Map<string,Hit>();
  for(const [name,list] of [["keyword",keyword],["semantic",semantic]] as const) {
    let rank=0;
    for(const {id} of list) {
      const hit=hits.get(id)??{id,score:0,keyword:null,semantic:null};
      if(hit[name]!==null)continue;
      if(++rank>settings.depth)break;
      hit[name]=rank;
      hit.score+=1/(settings.k+rank);
      hits.set(id,hit);
    }
  }
  return order([...hits.values()]);
}

export function rankVectors(index:Map<string,Float32Array[]>,query:Float32Array[]) {
  const scores:Score[]=[];
  for(const [id,chunks] of index) {
    let best=-1;
    for(const q of query)for(const vector of chunks){
      if(q.length!==vector.length)throw new Error("Embedding dimensions differ");
      let dot=0;
      for(let i=0;i<q.length;i++)dot+=q[i]*vector[i];
      best=Math.max(best,dot);
    }
    if(best>=settings.floor)scores.push({id,score:best});
  }
  return order(scores);
}
