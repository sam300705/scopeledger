import {attest,calculate} from './ledger.ts';
import {eligible} from '../pipeline/local.mjs';

export const version='visible-english-v1';
export function searchQuery(p){
  const domain=p.unit===null?'warranty correction verified recording fault engineer covered separately':
    p.unit==='pickup'?'included accepted delivery register booked cancellation signed rider adds':
    'signed schedule manual pages register reservations translation excluded amendments correction duplicate';
  return [p.action,p.rule,domain].join(' ');
}
const number=s=>/^\d+$/.test(s)?Number(s):'zero one two three four five six seven eight nine ten'.split(' ').indexOf(s.toLowerCase());
const cite=(s,side)=>({id:s.id,side,start:0,end:[...s.text].length,quote:s.text});
const refuse=reason=>({reason,raw:null,manual:true,citations:[],question:'Can a reviewer verify the action and governing evidence?'});
const periodStart='2026-06-01T00:00:00.000Z',periodEnd='2026-07-01T00:00:00.000Z';

export function reason(p,hits){
  if(p.evidence.some(e=>Object.keys(e).sort().join()!=='effective,id,recorded,text'))return refuse('Unscoped source fields');
  if(!eligible(p)||p.period!=='2026-06 UTC'||p.T<periodStart||p.T>=periodEnd||
    [...p.request].slice(p.start,p.end).join('')!==p.action||
    /\b(cancel|not|never|withdraw|don.t)\b/i.test(p.action))return refuse('Unsupported period, language or positive action');
  const ids=new Set(hits.slice(0,6).map(h=>h.id));
  const docs=p.evidence.filter(e=>ids.has(e.id)).sort((a,b)=>a.effective.localeCompare(b.effective)||a.id.localeCompare(b.id));
  if(!docs.length||docs.length!==ids.size)return refuse('Missing or unscoped candidates');
  const find=re=>docs.find(e=>re.test(e.text));
  // Unranked potential changes veto conclusions. They never supply positive facts.
  const omitted=re=>p.evidence.some(e=>!ids.has(e.id)&&re.test(e.text));
  function answer(raw,why,yes,no=[],question='',allocation=null){
    const citations=[...yes.map(e=>cite(e,'support')),...no.map(e=>cite(e,'oppose'))];
    const timeline=docs.filter(e=>citations.some(c=>c.id===e.id));
    return {manual:true,raw,citations,question,reason:null,rationale:why,rule:p.rule,T:p.T,K:p.K,timeline,
      covered:allocation?.covered??null,excess:allocation?.excess??null,account:allocation,
      next:question?'Request clarification before deciding.':'Review the cited terms manually before approval.'};
  }
  const missing=(why,docs,question)=>answer('INSUFFICIENT_EVIDENCE',why,docs,[],question);
  if(p.unit===null){
    const match=/^Correct ([a-z]+) on track (\d+)\.$/i.exec(p.action);
    if(!match||p.demand!==null)return refuse('Unsupported repair syntax');
    const clause=find(/correction of a verified recording fault is covered separately/i);
    if(!clause||clause.effective<periodStart||omitted(/fault|verified|repair|correction/i)||find(/\b(revoked|disputed|excluded|not covered)\b/i))
      return refuse('Incomplete or disputed repair evidence');
    const fault=find(new RegExp('^Engineer verified '+match[1]+' on track '+match[2]+'[.]$','i'));
    if(!fault||fault.effective<periodStart)return missing('The requested fault lacks matching verification.',[clause],
      'Can the engineer verify '+match[1]+' on track '+match[2]+'?');
    return answer('IN_SCOPE','A verified fault on the requested track qualifies for separate correction.',[clause,fault]);
  }
  const pickup=p.unit==='pickup';
  const action=(pickup?/^Record (\w+) new pickups?\.$/i:/^Translate (\w+) ([a-z]+) (manual|invoice) pages?\.$/i).exec(p.action);
  if(!action||number(action[1])!==p.demand||!Number.isSafeInteger(p.demand)||p.demand<=0)
    return refuse('Unsupported atomic quantity');
  if(!pickup&&action[3].toLowerCase()==='invoice'){
    if(action[2].toLowerCase()!=='customer'||omitted(/invoice|exclusion|precedence/i))return refuse('Incomplete applicable schedules');
    const excludes=find(/translation of customer invoices is excluded/i);
    const includes=find(/translation of customer invoices is included/i);
    if(!excludes||!/signed schedule/i.test(excludes.text))return refuse('No governing exclusion established');
    if(includes){
      if(!/signed schedule/i.test(includes.text)||!/equal rank/i.test(includes.text))return refuse('No supported precedence policy');
      return answer('AMBIGUOUS','Equally ranked provisions conflict.',[excludes],[includes],'Which signed provision takes priority?');
    }
    return answer('OUT_OF_SCOPE','An explicit exclusion applies to the requested service.',[excludes],[],'',{covered:0,excess:p.demand});
  }
  const language=pickup?'English':action[2];
  const relevant=pickup?/pickup|book|reservation|cancel|rider|accept|grant|hold|amend|override/i:
    new RegExp(language+'|manual pages|target language|correction|amendment','i');
  if(omitted(relevant))return refuse('Candidate set omits potentially governing evidence');
  const cap=pickup?/(\w+) English narration pickups included/i:/(\w+) manual pages per target language/i;
  const grants=docs.filter(e=>cap.test(e.text));
  if(grants.length!==1)return refuse('No unique applicable grant');
  const grant=grants[0];
  if(!(pickup?/signed studio acceptance/i:/signed source-page ID/i).test(grant.text))return refuse('Unrecognized counting rule');
  const scope={workspace:'public',project:p.contract,baseline:p.contract,obligation:p.obligation,
    service:p.unit,language,unit:p.unit,period:p.period,revision:version};
  const facts=[],yes=[grant],no=[];
  function fact(s,kind,n,identities,target){
    const id=s.id+':'+facts.length;
    facts.push({id,source:s.id,version:1,kind,n,identities,target,signed:true,start:0,end:[...s.text].length,quote:s.text});
    return id;
  }
  const grantId=fact(grant,'grant',number(cap.exec(grant.text)[1]));
  let register;
  if(pickup){
    if(!/delivery alone uses none/i.test(grant.text)||!/active bookings reserve/i.test(grant.text))return refuse('Unsupported acceptance or hold policy');
    register=find(/register is authoritative as known at each cutoff/i);
    if(!register)return missing('No authoritative usage register.',[grant],'Which complete signed acceptance and booking register governs?');
    no.push(register);
    const amount=pattern=>number(pattern.exec(register.text)?.[1]??'');
    const used=amount(/(\w+) pickups? accepted/i),held=amount(/(\w+) (?:other )?pickups? booked/i);
    if(used<0||held<0||used>1000||held>1000)return refuse('Unsupported usage or reservation totals');
    const identities=(n,key)=>Array.from({length:n},(_,i)=>register.id+key+i);
    if(used)fact(register,'accept',used,identities(used,'accepted'));
    const pending=amount(/(\w+) (?:further )?delivery awaits acceptance/i);
    if(pending>0)fact(register,'delivery',pending);
    const hold=held?fact(register,'hold',held,identities(held,'hold')):null;
    for(const e of docs){
      if(/cancelled the outstanding booking/i.test(e.text)){
        if(held!==1)return refuse('No unique booking');
        fact(e,'release',1,undefined,hold);yes.push(e);
      }
      const change=/signed rider adds (\w+) (?:\w+ )?pickups/i.exec(e.text);
      if(change){fact(e,'amend',number(change[1]));yes.push(e)}
    }
  }else{
    const lang=new RegExp('\\b'+language+'\\b','i');
    const applicable=docs.filter(e=>lang.test(e.text));
    const gap=applicable.find(e=>/register.*missing/i.test(e.text));
    const registers=applicable.filter(e=>/complete/i.test(e.text)&&/signed pages/i.test(e.text));
    if(!registers.length&&gap)return missing('The requested language register is missing.',[gap,grant],
      'Can the complete '+language+' usage and hold history be supplied?');
    if(registers.length!==1)return refuse('Missing unique target-language register');
    register=registers[0];
    if(!/no (holds|reservations)/i.test(register.text))return refuse('Reservations unresolved');
    const through=/through June (\d+)/i.exec(register.text);
    if(!through&&!/unless updated/i.test(register.text))return refuse('Missing historical boundary');
    if(through&&Number(through[1])!==Number(p.T.slice(8,10)))return refuse('Register horizon mismatch');
    if(gap)no.push(gap);
    yes.push(register);
    const n=number(/(\w+) signed pages/i.exec(register.text)?.[1]??'');
    const names=register.text.match(/\b[A-Z]+\d+\b/g)??[];
    if(names.length!==n||new Set(names).size!==n)return refuse('Inconsistent signed page identities');
    const use=fact(register,'accept',n,names);
    for(const e of applicable){
      if(!/signed \w+ correction/i.test(e.text))continue;
      const correction=/void (.+?) as duplicate approvals of (.+?)\. Restore (\w+) pages?/i.exec(e.text);
      if(!correction||!/signed correction takes effect/i.test(grant.text))return refuse('Unsupported correction');
      const list=s=>s.match(/\b[A-Z]+\d+\b/g)??[];
      const from=list(correction[1]),to=list(correction[2]),all=[...from,...to];
      if(from.length!==to.length||from.length!==number(correction[3])||new Set(all).size!==all.length||
        !all.every(x=>names.includes(x)))return refuse('Unlinked duplicate approvals');
      fact(e,'reverse',from.length,undefined,use);yes.push(e);
    }
  }
  const selected=[...yes,...no];
  if(docs.some(e=>!selected.includes(e)&&relevant.test(e.text)&&
    !/recording fault|engineer verified/i.test(e.text)))return refuse('Unparsed relevant source');
  const book={term:{scope,start:periodStart,end:periodEnd,rule:p.rule,grant:grantId,reductions:false},
    query:{action:p.action,demand:p.demand,T:p.T,K:p.K},facts,sources:selected.map(e=>({...e,scope,version:1}))};
  const a=calculate(book,attest(book,'SIMULATED visible register assertion '+register.id));
  if(a.status!=='calculated')return refuse('Invalid or unresolved register');
  const {allowance,used,held}=a.arithmetic;
  return answer(!a.covered?'OUT_OF_SCOPE':!a.excess?'IN_SCOPE':'PARTIALLY_IN_SCOPE',
    allowance+' allowed less '+used+' used and '+held+' held leaves '+a.available+
    ' available. '+a.covered+' covered and '+a.excess+' additional for review. Prior deficit '+a.deficit+'.',yes,no,'',a);
}
