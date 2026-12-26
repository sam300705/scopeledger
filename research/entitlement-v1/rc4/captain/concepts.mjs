const month='january february march april may june july august september october november december'.split(' ');
export const norm=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
const phrases=[
 [/\b(?:send|give|ship) back\b/g,'return'],[/\b(?:purchase price recovery|recover the purchase price|get reimbursed)\b/g,'refund'],
 [/\b(?:has to|is required to|is obliged to|shall)\b/g,'must'],
 [/\b(?:is not allowed to|must not|may not|cannot|is prohibited from)\b/g,'deny'],
 [/\b(?:is allowed to|is permitted to|has permission to)\b/g,'may'],
 [/\b(?:hand over|pass on)\b/g,'transfer'],[/\b(?:call off|terminate)\b/g,'cancel'],
 [/\b(?:fix|service work)\b/g,'repair'],[/\b(?:look over|examine)\b/g,'inspect'],
 [/\b(?:drop off|ship|dispatch)\b/g,'deliver'],[/\b(?:set aside|earmark)\b/g,'reserve']
];
export function paraphrase(s){
 let out=norm(s);
 for(const [pattern,to] of phrases)out=out.replace(pattern,to);
 return out;
}
const forms=['deliver delivered delivery delivers','return returned returning returns','repair repaired repairs',
 'inspect inspected inspection','transfer transferred transfers','cancel cancelled cancellation',
 'reserve reserved reservation','release released','refund refunded reimbursement',
 'reverse reversed reversal','retain retained retention','grant granted','consume consumed consumption'];
const lemma=new Map(forms.flatMap(g=>g.split(' ').map(w=>[w,g.split(' ')[0]])));
function iso(y,m,d){
 const date=new Date(Date.UTC(+y,+m-1,+d));
 return date.getUTCFullYear()===+y&&date.getUTCMonth()+1===+m&&date.getUTCDate()===+d?date.toISOString().slice(0,10):null;
}
export function dates(s){
 const when=/effective(?: on)? (\d{4})-(\d\d)-(\d\d)(?: (?:to|through) (\d{4})-(\d\d)-(\d\d))?/.exec(s);
 const known=/(?:known by|recorded(?: on)?) (\d{4})-(\d\d)-(\d\d)/.exec(s);
 const range=/effective ([a-z]+) (?:(\d{1,2})[–-](\d{1,2}) )?(\d{4})/.exec(s);
 const record=/recorded ([a-z]+) (\d{1,2})(?: (\d{4}))?/.exec(s);
 let start=when?iso(...when.slice(1,4)):null,end=when?.[4]?iso(...when.slice(4)):start;
 let seen=known?iso(...known.slice(1)):null;
 if(range&&!when){
   const m=month.indexOf(range[1])+1,y=range[4];
   start=iso(y,m,range[2]??1);
   end=iso(y,m,range[3]??new Date(Date.UTC(+y,m,0)).getUTCDate());
   if(record)seen=iso(record[3]??y,month.indexOf(record[1])+1,record[2]);
 }
 return {start,end,seen};
}
export function concepts(text){
 const s=paraphrase(text);
 const words=s.match(/[\p{L}\p{M}\p{N}_-]+/gu)??[];
 const actions=[...new Set(words.map(w=>lemma.get(w)).filter(Boolean))];
 const passive=/\b(?:be|is|was|were|are) (\w+ed)\b/.exec(s);
 const recipient=/\bto ([\p{L}\p{M}\p{N}_-]+)(?:[?.!,]|$| by )/u.exec(s)?.[1];
 const actor=passive?/\bby ([\p{L}\p{M}\p{N}_-]+)/u.exec(s)?.[1]:
   /(?:^|: )([\p{L}\p{M}\p{N}_-]+) (?:may|must|deny|can) /u.exec(s)?.[1];
 const qty=/\b(below|under|above|over|exactly|at least|at most|at|from)?\s*(\d{1,12}) (kg|lb|hours?|rounds?|days?|units?)( or more| or less)?\b/.exec(s);
 const revision=/\brevision (\d+)\b/.exec(s);
 const parent=/\b(?:replaces|supersedes) revision (\d+)\b/.exec(s);
 return {actions,actor,recipient,passive:!!passive,negative:/\b(?:deny|never|forbidden|not|prohibited)\b/.test(s),
  quantity:qty?{n:Number(qty[2]),unit:qty[3].replace(/s$/,''),op:qty[4]?.trim()??qty[1]??'exactly'}:null,
  dates:dates(s),revision:revision?.[1],parent:parent?.[1]};
}
export function applies(q,p){
 if(!q||!p||q.unit!==p.unit)return false;
 const a=q.n,b=p.n;
 switch(p.op){
  case 'below':case 'under':return a<b;
  case 'above':case 'over':return a>b;
  case 'at least':case 'or more':return a>=b;
  case 'at most':case 'or less':return a<=b;
  default:return a===b;
 }
}
