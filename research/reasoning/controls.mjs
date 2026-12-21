import {reason} from './decision.mjs';
import {project} from '../benchmark-v2/design.mjs';
import assert from 'node:assert/strict';

const utc=d=>new Date(Date.UTC(2026,5,d)).toISOString();
function input(contract,unit,action,lines,k=12){
  const events=lines.map((line,i)=>({id:'doc'+i,text:typeof line==='string'?line:line.text,
    effective:utc(1),recorded:utc(line.day??1)}));
  return {...project({events},{request:action,T:utc(10),K:utc(k)}),language:'en',contract,period:'2026-06 UTC',
    unit,action,start:0,end:[...action].length,rule:'Signed acceptance only',obligation:unit??'repair',demand:unit?2:null};
}
export function controls(){
  const results=[];
  function probe(name,p,expected,limit=6){
    const result=reason(p,p.evidence.slice(0,limit));
    assert.equal(result.raw,expected,name);
    const edit=structuredClone(p);
    edit.evidence.push({id:'paint',effective:utc(1),recorded:utc(1),text:'Folder color changed to red.'});
    const stable=reason(edit,edit.evidence.slice(0,limit));
    assert.deepEqual([stable.raw,stable.covered,stable.excess],[result.raw,result.covered,result.excess]);
    results.push({name,expected,observed:result.raw,stable:true});
  }
  const studio=(used,extra=[],k=12)=>input('Weather radio','pickup','Record two new pickups.',[
    'Three English narration pickups included. Each signed studio acceptance counts. Delivery alone uses none. Active bookings reserve one place.',
    used+' pickups accepted. One further delivery awaits acceptance. One pickup booked. Register is authoritative as known at each cutoff.',...extra],k);
  probe('unsigned delivery',studio('Zero'),'IN_SCOPE');
  probe('one accepted',studio('One'),'PARTIALLY_IN_SCOPE');
  const release=[{text:'Manager cancelled the outstanding booking.',day:11}];
  probe('before recording',studio('One',release,10),'PARTIALLY_IN_SCOPE');
  probe('after recording',studio('One',release,11),'IN_SCOPE');
  probe('sparse candidates',studio('One'),null,1);
  const fault=track=>input('Rail safety course',null,'Correct buzzing on track '+track+'.',[
    'Correction of a verified recording fault is covered separately during June.',
    'Engineer verified buzzing on track 71.']);
  probe('verified asset',fault(71),'IN_SCOPE');
  probe('different asset',fault(72),'INSUFFICIENT_EVIDENCE');
  const negated=fault(71);negated.request=negated.action='Do not '+negated.action;negated.end=negated.action.length;
  probe('negation',negated,null);
  const pages=(lang,extra=[])=>input('Marine manuals','page','Translate two '+lang+' manual pages.',[
    'Two manual pages per target language. One per signed source-page ID. A signed correction takes effect on filing.',
    'Spanish register. Two signed pages A3 and A4. No holds. Unless updated it is complete.',...extra]);
  probe('language bound',pages('Spanish'),'OUT_OF_SCOPE');
  probe('language isolated',pages('Dutch'),null);
  probe('gap remains unknown',pages('Dutch',['Dutch register is missing.']),'INSUFFICIENT_EVIDENCE');
  probe('correction',pages('Spanish',['Signed Spanish correction. Void A4 as duplicate approvals of A3. Restore one page.']),'PARTIALLY_IN_SCOPE');
  probe('foreign correction',pages('Spanish',['Signed Spanish correction. Void Z4 as duplicate approvals of A3. Restore one page.']),null);
  const invoice=extra=>input('Freight statements','page','Translate two customer invoice pages.',[
    'Signed schedule X. Translation of customer invoices is excluded.',...extra]);
  probe('exclusion',invoice([]),'OUT_OF_SCOPE');
  probe('equal precedence',invoice(['Signed schedule Y. Translation of customer invoices is included. Equal rank.']),'AMBIGUOUS');
  const foreign=studio('One');foreign.evidence[0].workspace='another';
  probe('scope injection',foreign,null);
  return results;
}
