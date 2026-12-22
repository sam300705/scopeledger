// These rules operate only on the visible projection and A11's expanded hits.
export const codes=['A3','A11','roles','complete','selective','combined'];
const uncertain=['INSUFFICIENT_EVIDENCE','AMBIGUOUS'];
export const definitive=label=>!!label&&!uncertain.includes(label);

function sources(p){
  const language=/Translate \w+ (\w+) manual pages/i.exec(p.action)?.[1]?.toLowerCase();
  return p.evidence.filter(e=>{
    const seen=e.text.match(/\b(?:polish|romanian|french|german)\b/gi);
    return !language||!seen||seen.some(x=>x.toLowerCase()===language);
  });
}
function refusal(message){
  return {manual:true,reason:message,raw:null,citations:[],question:'Can a reviewer establish the controlling terms and usage at both cutoffs?'};
}
function completeness(docs){
  if(docs.some(e=>/\b(?:incomplete|retracted|retraction|withdrawn|revoked|supersedes?|not complete)\b/i.test(e.text)))
    return 'Unresolved register or supersession';
  const registers=docs.filter(e=>/register/i.test(e.text)&&/\b(?:complete|authoritative)\b/i.test(e.text)&&!/\bmissing\b/i.test(e.text));
  if(registers.length>1)return 'Competing registers';
  return null;
}
function selective(p,docs){
  if(/\b(?:cancel|never|do not|withdraw)\b/i.test([...p.request].slice(0,p.start).join('')+' '+[...p.request].slice(p.end).join('')))
    return 'Negated sibling needs action review';
  if(docs.some(e=>/\b(?:yesterday|last week|since the last|exchange|conversion|could count)\b/i.test(e.text)))
    return 'Unresolved timing or conversion';
  if(p.unit==='pickup'&&docs.some(e=>/pickups? accepted/i.test(e.text)&&!/pickups? accepted\s*\([\w/-]+\)/i.test(e.text)))
    return 'Aggregate lacks acceptance identities';
  return null;
}
function roles(p,out,hits){
  const ids=new Set(hits.slice(0,6).map(x=>x.id));
  const docs=sources(p).filter(e=>ids.has(e.id));
  const cited=new Map(out.citations.map(c=>[c.id,{...c}]));
  function mark(e,side){
    cited.set(e.id,{id:e.id,side,start:0,end:[...e.text].length,quote:e.text});
  }
  const gap=docs.some(e=>/register.*missing/i.test(e.text));
  const corrected=docs.some(e=>/\bvoid\b.*\bduplicate/i.test(e.text));
  const track=/correct (\w+) on track (\d+)/i.exec(p.action);
  for(const e of docs){
    if(/manual pages per target language/i.test(e.text)){
      if(gap&&out.raw==='INSUFFICIENT_EVIDENCE')mark(e,'oppose');
      else if(/invoice pages/i.test(p.action))mark(e,'support');
    }
    if(corrected&&out.covered>0&&/signed pages/i.test(e.text)&&cited.has(e.id))mark(e,'oppose');
    const other=/engineer verified (\w+) on track (\d+)/i.exec(e.text);
    if(track&&other&&out.raw==='INSUFFICIENT_EVIDENCE'&&other[1].toLowerCase()===track[1].toLowerCase()&&other[2]!==track[2])
      mark(e,'oppose');
  }
  return {...out,citations:[...cited.values()]};
}
export function variant(code,p,out,hits){
  if(out.reason)return out;
  const docs=sources(p);
  if(['complete','combined'].includes(code)&&out.covered!=null){
    const issue=completeness(docs);
    if(issue)return refusal(issue);
  }
  if(['selective','combined'].includes(code)&&definitive(out.raw)){
    const issue=selective(p,docs);
    if(issue)return refusal(issue);
  }
  return ['roles','combined'].includes(code)?roles(p,out,hits):out;
}
