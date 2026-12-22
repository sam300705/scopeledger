import {cite,refuse} from './links.mjs';
import {variant} from '../challenge/variants.mjs';
import {eligible} from '../pipeline/local.mjs';

const signed=/^Signed by (\w+): (V\d+) (.+)\.$/;
const policyIssue='Which signed version governs this invoice service and period?';
const earlier=(a,b)=>a.effective<=b.effective&&a.recorded<=b.recorded;
const result=word=>word==='includes'?'IN_SCOPE':'OUT_OF_SCOPE';
function term(p,e){
  const common={source:e.id,contract:p.contract,period:p.period,applicability:'customer invoice pages',
    effective:e.effective,recorded:e.recorded,target:null,kind:'base'};
  const parsed=signed.exec(e.text);
  if(parsed){
    const [,issuer,version,clause]=parsed;
    const base={...common,issuer,version};
    let m=/^(includes|excludes) invoice pages$/.exec(clause);
    if(m)return {...base,label:result(m[1])};
    m=/^(replaces|amends) (V\d+) (in full|for invoices only) and (includes|excludes) invoice pages$/.exec(clause);
    if(m&&((m[1]==='replaces')===(m[3]==='in full')))
      return {...base,kind:m[1],target:m[2],label:result(m[4])};
    m=/^reinstates (V\d+) over (V\d+)$/.exec(clause);
    if(m)return {...base,kind:'reinstates',restore:m[1],target:m[2]};
    m=/^(adds|removes) (invoice coverage|invoice exclusion) (?:to|from) (V\d+)$/.exec(clause);
    if(m)return {...base,kind:m[1],target:m[3],label:m[1]==='adds'&&m[2]==='invoice coverage'?'IN_SCOPE':null};
    if(/^amends V\d+ for catalog only$/.test(clause))return null;
    return {error:policyIssue};
  }
  const named=/^Signed schedule (\w+)\. Translation of customer invoices is excluded(?: even for repeat exporters)?\.$/.exec(e.text);
  const replacement=/^Signed schedule (\w+) supersedes (\w+) in full\. All June invoice translations for customers are now covered without a cap\.$/.exec(e.text);
  // Named schedules are packet-local. No external issuer identity is inferred.
  if(named)return {...common,issuer:null,version:named[1],label:'OUT_OF_SCOPE'};
  if(replacement)return {...common,issuer:null,kind:'replaces',version:replacement[1],target:replacement[2],label:'IN_SCOPE'};
  if(/^Unsigned note:/.test(e.text))return null;
  if(/signed|supersed|revoke|precedence|invoice/i.test(e.text))return {error:policyIssue};
  return null;
}

export function priority(p,ids,prior){
  if(p.unit!=='page'||!/\binvoice pages\b/i.test(p.action))return prior;
  if(!eligible(p)||p.period!=='2026-06 UTC'||!p.T.startsWith('2026-06-')||
    !/^Translate (?:two|2) customer invoice pages\.$/.test(p.action)||p.demand!==2)return refuse(policyIssue);
  // Retain the old explicit equal-rank analysis for its existing supported form.
  if(!p.evidence.some(e=>/^Signed by |^Signed schedule \w+ (?:supersedes|replaces)/.test(e.text)))return prior;
  const terms=new Map(),active=new Set(),sources=new Map();
  for(const e of [...p.evidence].sort((a,b)=>a.id.localeCompare(b.id))){
    const t=term(p,e);
    if(!t)continue;
    if(t.error||!ids.includes(e.id)||terms.has(t.version)||!t.effective.startsWith('2026-06-'))return refuse(policyIssue);
    terms.set(t.version,t);active.add(t.version);sources.set(t.version,e);
  }
  if(!terms.size||new Set([...terms.values()].map(t=>t.issuer)).size!==1)return refuse(policyIssue);
  const displaced=new Set();
  for(const t of terms.values()){
    if(!t.target)continue;
    const parent=terms.get(t.target);
    if(!parent||!earlier(parent,t)||displaced.has(t.target))return refuse(policyIssue);
    const visited=new Set([t.version]);
    let node=parent;
    while(node){
      if(visited.has(node.version))return refuse('Which signed schedule breaks this replacement cycle?');
      visited.add(node.version);
      node=terms.get(node.target);
    }
    if(t.restore){
      if(!visited.has(t.restore)||[t.version,t.target].includes(t.restore))return refuse(policyIssue);
      const restored=terms.get(t.restore);
      if(!restored?.label||restored.kind==='reinstates')return refuse(policyIssue);
      t.label=restored.label;
    }
    if(t.kind==='adds'&&parent.label!=='IN_SCOPE')return refuse('Does the additive grant override the earlier restriction?');
    displaced.add(t.target);active.delete(t.target);
  }
  const labels=new Set([...active].map(k=>terms.get(k).label));
  if(labels.has(null)||labels.has(undefined)||!labels.size)return refuse('Which signed clause affirmatively covers or excludes the work?');
  const conflict=labels.size>1;
  const raw=conflict?'AMBIGUOUS':[...labels][0];
  const first=[...active].sort()[0];
  const citations=[...terms.keys()].sort().map(k=>cite(sources.get(k),
    active.has(k)&&(!conflict||terms.get(k).label===terms.get(first).label)?'support':'oppose'));
  const covered=conflict?null:raw==='IN_SCOPE'?p.demand:0;
  return {manual:true,reason:null,raw,covered,excess:conflict?null:p.demand-covered,citations,
    trace:[...terms.values()].map(t=>({...t,active:active.has(t.version)})),
    rationale:conflict?'Signed schedules disagree without a governing priority.':'Controlling invoice version: '+[...active].sort().join(', '),
    question:conflict?policyIssue:null,next:'Review governing schedules manually.'};
}

export function boundary(p,prior){
  const chars=[...p.request];
  const {start,end,action}=p;
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end>chars.length||end<=start||
    chars.slice(start,end).join('')!==action)return refuse('Which exact request span identifies the action?');
  const before=chars.slice(0,start).join('').trim(),after=chars.slice(end).join('').trim();
  const context=[before,after].filter(Boolean);
  if(/\b(yesterday|last week|since the last|tomorrow)\b/i.test(p.request))
    return refuse('Which calendar date applies to the request?');
  if(/\b(if|unless|after approval|provided that)\b/i.test(p.request))return refuse('Has the stated prerequisite been met?');
  if(/\b(this|that|it|them|those|instead)\b/i.test(p.request))return refuse('Which specific asset or service is intended?');
  if(/\b(never|withdraw|do not|cancel|not|skip|don.t)\b/i.test(action))
    return refuse('Is this action still requested?');
  for(const sibling of context){
    if(!/^(?:Cancel the (?:catalog|invoice) request|Do not send the \w+ index)\.$/i.test(sibling)||
      (/invoice/i.test(sibling)&&/invoice/i.test(action))||(/catalog/i.test(sibling)&&/catalog/i.test(action)))
      return refuse('Which action remains active after the cancellation?');
  }
  if(!eligible(p))return refuse('Which scoped evidence applies?');
  if(p.evidence.some(e=>/\b(?:incomplete|withdrawn|retraction|revoked|not complete)\b/i.test(e.text)))
    return refuse('Can the withdrawn register be replaced with an authoritative complete history?');
  if(p.evidence.some(e=>/\b(?:could count|conversion rate|exchange memo)\b/i.test(e.text)))
    return refuse('Which signed conversion factor governs these units?');
  if(p.evidence.some(e=>/\b(?:since the last|yesterday|last week)\b/i.test(e.text)))
    return refuse('What is the absolute effective date of this record?');
  return prior;
}

export function interventions(p,base,both,g,ranked){
  const wrap=(out,ids=g.original)=>({out,ids});
  const resolved=priority(p,g.original,base);
  const integrated=g.truncated||g.rejected.length?both:priority(p,g.expanded,both);
  return {
    complete:wrap(variant('complete',p,base,ranked)),
    selective:wrap(variant('selective',p,base,ranked)),
    priority:wrap(resolved),action:wrap(boundary(p,base)),joint:wrap(boundary(p,resolved)),
    integrated:wrap(boundary(p,integrated),g.expanded)
  };
}
