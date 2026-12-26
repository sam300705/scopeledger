import {allocate} from '../../rc2/accounting/index.mjs';
import {canonical} from '../../integration/intake.mjs';
import {instant} from '../../rc4/captain/review.mjs';
import {check,id,passages,locate,sha} from '../../rc3/core/intake.mjs';
const digest=x=>sha(canonical(x));
export const policyKey=p=>digest({parser:1,p});
const positive=n=>Number.isSafeInteger(n)&&n>0;
const actions=['grant','reserve','release','consume','convert','reverse'];
const question={
 INPUT:'Can the editor supply a complete review with a valid request and unit?',
 TERM:'Can the editor classify the unsupported text or supply a corrected source?',
 RULE:'Which verified rule permits this actor and action at the event date?',
 PRIORITY:'Which signed amendment replaces the earlier rule and from what date?',
 CONFLICT:'Which instrument resolves the opposing instructions?',
 CONDITION:'Can the reviewer confirm the missing prerequisite or exception?',
 DISPUTE:'Which verified record settles the disputed quantity?',
 BALANCE:'Can the reviewer reconcile quantities, owners and target events?',
 ORDER:'Can the editor establish a unique chronology and event identity?'
};
// Called only inside a reviewed inventory transaction. No retrieved hit is parsed as proof.
export function resolve(records,p,demand){
 const evidence=[],warnings=[],trace=[],events=[],rules=new Map(),facts=new Map(),replaced=new Map();
 const issue=reason=>({status:'clarify',reason,question:question[reason],evidence,warnings,trace});
 try{
  check(positive(demand)&&id(p.ledger)&&['round','hour','minor'].includes(p.unit)&&
    (p.unit==='minor'?/^[A-Z]{3}$/.test(p.currency):p.currency===null)&&p.T<instant(p.end),'INPUT');
  instant(p.T);instant(p.K);
  const unit=p.unit==='minor'?p.currency+'-minor':p.unit;
  for(const {d,e,r} of records){
    check(instant(e)<=p.T&&instant(r)<=p.K,'INPUT');
    for(const part of passages(d)){
      check(evidence.length<500,'INPUT');
      const ref=locate(d,part),i=evidence.push({...ref,effective:e,recorded:r})-1;
      const text=part.text.trim();
      let m;
      if((m=/^Rule (\w+): (\w+) (may|must|must not) (\w+) (\S+?)(?: if (\w+))?(?: unless (\w+))?(?: replaces (\w+))?\.$/.exec(text))){
        const [,key,actor,modal,action,u,condition,except,prior]=m;
        check(!rules.has(key)&&u===unit&&actions.includes(action),'TERM');
        rules.set(key,{key,actor,modal,action,condition,except,prior,e,i});
      }else if((m=/^Fact (\w+): (yes|no)(?: requires (\w+))?\.$/.exec(text))){
        check(!facts.has(m[1]),'CONFLICT');facts.set(m[1],{yes:m[2]==='yes',depends:m[3],e,i});
      }else if((m=/^Event (\w+): (\w+) (\w+) ([1-9]\d*) (\S+?)(?: against (\w+))?\.$/.exec(text))){
        const [,key,actor,action,n,u,target]=m;
        check(actions.includes(action)&&positive(+n)&&u===unit&&!!target===['release','convert','reverse'].includes(action),'TERM');
        events.push({i,d,e,r,key,actor,action,n:+n,target});
      }else if(/^Dispute: /.test(text))return issue('DISPUTE');
      else if(/^(Message|Approval|Invoice|Payment|Acknowledgment|Refund request|Change request): .+/.test(text))warnings.push(i);
      else if(!/^(Agreement|Amendment): [\w -]+$/.test(text)){
        const link=/^Supplements ([\w-]+)@([\w-]+)$/.exec(text);
        check(link&&records.some(x=>x.d.id===link[1]&&x.d.revision===link[2]&&x.e<e),'TERM');
      }
    }
  }
  for(const t of rules.values())if(t.prior){
    const old=rules.get(t.prior);
    check(old&&old.e<t.e&&old.action===t.action&&old.actor===t.actor&&!replaced.has(old.key),'PRIORITY');
    replaced.set(old.key,t);
  }
  function fact(key,at,path,seen=new Set()){
    const f=facts.get(key);
    check(f&&f.e<=at&&!seen.has(key),'CONDITION');
    seen.add(key);path.push(f.i);
    if(f.depends)check(fact(f.depends,at,path,seen),'CONDITION');
    return f.yes;
  }
  const rows=[],keys=new Set();
  for(const a of events.sort((a,b)=>a.e.localeCompare(b.e))){
    check(!keys.has(a.key)&&rows.at(-1)?.at!==a.e,'ORDER');keys.add(a.key);
    const path=[a.i],active=[];
    trace.push({event:a.key,path});
    for(const t of rules.values()){
      if(t.e>a.e||t.actor!==a.actor||t.action!==a.action)continue;
      path.push(t.i);
      if(replaced.get(t.key)?.e<=a.e)continue;
      if(t.condition&&!fact(t.condition,a.e,path))continue;
      if(t.except&&fact(t.except,a.e,path))continue;
      active.push(t);
    }
    check(active.length,'RULE');
    if(active.some(t=>t.modal==='must not')){
      if(active.some(t=>t.modal!=='must not'))return issue('CONFLICT');
      return {...issue('RULE'),status:'refuse',question:'A prohibition applies. Refer the cited terms to the reviewer.'};
    }
    rows.push({id:a.key,key:a.key,kind:a.action,n:a.n,seq:rows.length,at:a.e,known:a.r,ledger:p.ledger,
      revision:a.d.revision,unit:p.unit,currency:p.currency,source:a.d.id,
      ...(a.action==='grant'?{end:p.end,carry:null}:{owner:a.actor,...(a.target?{target:a.target}:{grants:null})})});
  }
  const ledger=allocate({version:'accounting-2',unit:p.unit,currency:p.currency,ledger:p.ledger,revision:'review',
    order:'fifo',expiry:'expire',cross:'honor',undo:false},rows,p.T);
  check(ledger.ok,'BALANCE');
  const {A,H,C,G}=ledger.totals;
  check(BigInt(A)+BigInt(H)+BigInt(C)===BigInt(G),'BALANCE');
  const covered=Math.min(A,demand),excess=demand-covered;
  return {status:'review',unit,evidence,warnings,trace,ledger,amounts:{available:A,covered,excess,demand},
   obligations:[...rules.values()].filter(t=>t.modal==='must'&&!replaced.has(t.key)).map(t=>t.i),
   summary:G+' granted, '+C+' consumed and '+H+' held. '+A+' '+unit+' units available.',
   question:excess?'Which verified grant covers the remaining '+excess+' units?':null};
 }catch(e){return issue(Object.hasOwn(question,e.message)?e.message:'INPUT');}
}
export function verifyAnswer(records,policy,demand,answer){
 return canonical(resolve(records,policy,demand))===canonical(answer);
}
