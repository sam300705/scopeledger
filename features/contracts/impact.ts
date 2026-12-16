import {amount} from "@/features/analysis/domain";
import {tokens} from "@/features/retrieval/rank";
import type {Term} from "./model";

export function changedSpan(text:string,other:string){
  const words=text.split(/(\s+)/),compare=other.split(/(\s+)/);
  let start=0,end=0;
  const limit=Math.min(words.length,compare.length);
  while(start<limit&&words[start]===compare[start])start++;
  while(start+end<limit&&words[words.length-end-1]===compare[compare.length-end-1])end++;
  return [words.slice(0,start).join(""),words.slice(start,words.length-end).join(""),words.slice(words.length-end).join("")];
}

const limit=(term:Term)=>["Quantity limit","Revision limit"].includes(term.category);
const stop=new Set("include includes excludes exclude excluded included scope up max maximum limit only deliver delivered provide build add no not out".split(" "));
const subjects=(text:string)=>new Set(tokens(text).filter(t=>!stop.has(t)&&t.length>2));
const overlap=(a:Set<string>,b:Set<string>)=>a.size&&b.size&&[...a].filter(t=>b.has(t)).length/Math.min(a.size,b.size)>=0.75;

function price(text:string){
  const match=text.match(/\b(USD|GBP|INR|EUR)\s*([0-9]{1,10})(?:\.([0-9]{1,2}))?(?![\d%]|[.,]\d)/i);
  if(!match||/\d/.test(text.replace(match[0],"")))return;
  return {currency:match[1].toUpperCase(),minor:Number(match[2])*100+Number((match[3]??"").padEnd(2,"0"))};
}

export function impact(before:Term,after:Term){
  if(limit(before)&&before.category===after.category){
    const a=amount(before.text),b=amount(after.text);
    if(a&&b&&a.unit===b.unit&&a.value!==b.value){
      return `Quantity · ${a.value} → ${b.value} (${a.unit}). Review effort and delivery impact.`;
    }
  }
  if([before,after].some(t=>["Commercial term","Payment term"].includes(t.category))){
    const a=price(before.text),b=price(after.text);
    if(a&&b&&a.currency===b.currency&&a.minor!==b.minor){
      const delta=b.minor-a.minor;
      return `Quoted figure changed by ${delta>0?"+":""}${(delta/100).toFixed(2)} ${a.currency}. Check units, timing and tax before repricing.`;
    }
    return "Review pricing, currency and payment obligations.";
  }
  if(before.category!==after.category)return "Classification changed. Check which obligations now apply.";
  return "Review any changes to effort, fees and timing.";
}

// Candidate pairs only. A reviewer decides whether two clauses govern the same work.
export function conflicts(terms:Term[]){
  const rows=terms.map(t=>({term:t,words:subjects(t.text.replace(/\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)\b/gi,"")),number:limit(t)?amount(t.text):null}));
  const pairs:{first:Term;second:Term;reason:string}[]=[];
  for(const [i,a] of rows.entries()){
    for(const b of rows.slice(i+1)){
      const opposite=(a.term.category==="Exclusion"&&b.term.category==="Deliverable")||
        (b.term.category==="Exclusion"&&a.term.category==="Deliverable");
      const different=a.number&&b.number&&a.term.category===b.term.category&&a.number.unit===b.number.unit&&a.number.value!==b.number.value;
      if((opposite||different)&&overlap(a.words,b.words)){
        pairs.push({first:a.term,second:b.term,reason:opposite?"Possible inclusion and exclusion overlap":"Different limits on related terms"});
        if(pairs.length===10)return pairs;
      }
    }
  }
  return pairs;
}
