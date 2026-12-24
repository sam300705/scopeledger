import terms from './terms.json' with {type:'json'};
const words=s=>s.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)??[];
function encode(tokens){
  const vector=Array(16).fill(0);
  for(const token of tokens) if(Object.hasOwn(terms,token))
    terms[token].forEach((v,i)=>vector[i]+=v);
  const length=Math.hypot(...vector)||1;
  return vector.map(x=>x/length);
}
export function rank(spans,query,mode='hybrid'){
  if(!['hybrid','lexical','semantic'].includes(mode)||typeof query!=='string'||query.length>256) throw Error('INVALID_QUERY');
  const tokens=words(query);
  if(tokens.length>32) throw Error('INVALID_QUERY');
  const q=[...new Set(tokens)], embedding=encode(q);
  if(!q.length||q.length>32) throw Error('INVALID_QUERY');
  const docs=spans.map(ref=>({ref,tokens:words(ref.quote)}));
  const avg=docs.reduce((n,d)=>n+d.tokens.length,0)/docs.length||1;
  const weights=q.map(t=>{
    const df=docs.filter(d=>d.tokens.includes(t)).length;
    return Math.log(1+(docs.length-df+.5)/(df+.5));
  });
  return docs.map(({ref,tokens})=>{
    const bm=q.reduce((sum,t,i)=>{
      const n=tokens.filter(k=>k===t).length;
      return sum+weights[i]*n*2.2/(n+1.2*(.25+.75*tokens.length/avg));
    },0);
    const cos=encode(tokens).reduce((sum,v,i)=>sum+v*embedding[i],0);
    const semantic=cos>.25?cos:0;
    const score=mode==='lexical'?bm:mode==='semantic'?semantic:bm/(1+bm)+.6*semantic;
    return {ref,score:Math.round(score*1e6)/1e6};
  }).filter(d=>d.score>0).sort((a,b)=>b.score-a.score ||
    (a.ref.sourceId===b.ref.sourceId?a.ref.startByte-b.ref.startByte:a.ref.sourceId<b.ref.sourceId?-1:1)).slice(0,10);
}
