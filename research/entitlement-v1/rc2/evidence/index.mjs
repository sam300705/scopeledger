import {hash,id,shape,proofChecker} from '../../integration/intake.mjs';

export function segment({id:sourceId,revision,text,sha256}){
  if(!id(sourceId)||!id(revision)||typeof text!=='string'||!text.isWellFormed()||
    !text.trim()||Buffer.byteLength(text)>65536||hash(text)!==sha256) throw Error('INVALID_DOCUMENT');
  const spans=[];
  let startByte=0;
  for(const match of text.matchAll(/[^\r\n;]+|[\r\n;]+/gu)){
    const quote=match[0],endByte=startByte+Buffer.byteLength(quote);
    if(quote.trim() && !quote.startsWith(';')) spans.push({sourceId,revision,startByte,endByte,quote});
    startByte=endByte;
    if(spans.length>512) throw Error('TOO_MANY_SPANS');
  }
  return spans;
}

// A deliberately narrow grammar. Unrecognized prose remains unstructured.
export function suggest(ref){
  const hit=/^(allow|prohibit) ([A-Za-z0-9_.-]+) (grant|amend|reserve|release|convert|consume|reverse)$/.exec(ref.quote);
  if(!hit) return null;
  const [,effect,actor,action]=hit;
  return {ref,actor,action,effect};
}

export function verifySuggestion(sources,candidate){
  if(!shape(candidate,'ref actor action effect')) throw Error('BAD_SUGGESTION');
  proofChecker(sources)([candidate.ref]);
  const source=sources.find(s=>s.id===candidate.ref.sourceId);
  const expected=suggest(candidate.ref);
  // Do not accept cherry-picked substrings of a longer qualified sentence.
  if(!expected || !segment(source).some(s=>s.startByte===candidate.ref.startByte && s.endByte===candidate.ref.endByte) ||
     ['actor','action','effect'].some(k=>candidate[k]!==expected[k])) throw Error('BAD_SUGGESTION');
  return {status:'human-review-only',...structuredClone(expected)};
}

export function inspect(sources){
  const spans=sources.flatMap(segment);
  if(spans.length>4096) throw Error('TOO_MANY_SPANS');
  const proposals=spans.map(suggest).filter(Boolean);
  const groups=new Map();
  for(const item of proposals){
    const key=item.actor+'/'+item.action;
    if(!groups.has(key)) groups.set(key,new Set());
    groups.get(key).add(item.effect);
  }
  const conflicts=[...groups].filter(([,s])=>s.size>1).map(([key])=>key);
  return {spans,proposals,conflicts,questions:conflicts.map(k=>'Which signed precedence term governs '+k+'?')};
}
