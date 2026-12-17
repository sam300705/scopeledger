import {movement,reconcile,} from "./ledger";
import {calendarDay} from "@/lib/calendar";

export type ProjectRow={id:string;name:string;budget:number;due_date:string;clientId:string;client:string;archived_at:string|null};
export type RequestRow={id:string;project_id:string;title:string;status:string;amount:number;delay_days:number;
  created_at:string;analysis:string|null;decision:string|null;classification:string|null;
  issued_at:string|null;expires:string|null;zone:string|null;revoked_at:string|null;quote:number|null;
  quoteCurrency:string|null;accepted:string|null};
export type LedgerRow={change_id:string;project_id:string;currency:string;sequence:number;entry:string;created_at:string};

function empty(){
  return {budget:0,pending:0,approved:0,delivered:0,uninvoiced:0,invoiced:0,credited:0,received:0,outstanding:0,overdue:0};
}
type Totals=ReturnType<typeof empty>;
function add(total:Totals,values:Partial<Totals>){
  for(const key of Object.keys(values) as (keyof Totals)[]){
    total[key]+=values[key]??0;
    if(!Number.isSafeInteger(total[key])||total[key]<0)throw Error("Invalid portfolio total");
  }
}

export function portfolio(projects:ProjectRow[],requests:RequestRow[],rows:LedgerRow[],currency:string,zone:string,date:string,today:string,
  reviews:{project_id:string;created_at:string;action:string}[]=[],now=new Date()){
  const grouped=new Map(projects.map(p=>[p.id,{...p,totals:empty(),impacts:[] as Pick<RequestRow,"id"|"title"|"delay_days"|"status">[],activity:[] as {id:string;at:string;day:string;title:string;kind:string}[],
    overdueInvoices:[] as {id:string;title:string;outstanding:number}[],pipeline:[] as {id:string;title:string;review:boolean;clarify:boolean;
    ambiguous:boolean;expiring:boolean;quote:number|null;amount:number}[],turnaround:[] as number[],
    trends:{} as Record<string,{requests:number;reviews:number;corrections:number}>}]));
  function period(id:string,at:string){
    const project=grouped.get(id);
    if(!project)throw Error("Missing project");
    const month=calendarDay(zone,new Date(at)).slice(0,7);
    return project.trends[month]??={requests:0,reviews:0,corrections:0};
  }
  for(const review of reviews){
    const bucket=period(review.project_id,review.created_at);
    bucket.reviews++;
    if(review.action==="correct")bucket.corrections++;
  }
  const byId=new Map(requests.map(c=>[c.id,c]));
  const history=new Map<string,Parameters<typeof reconcile>[0]>();
  for(const row of rows){
    const change=byId.get(row.change_id);
    if(!change||change.project_id!==row.project_id||row.currency!==currency||
      !["approved","delivered"].includes(change.status))throw Error("Ledger conflict");
    const day=calendarDay(zone,new Date(row.created_at));
    if(day>date)continue;
    const entries=history.get(change.id)??[];
    const stored=JSON.parse(row.entry);
    const entry=movement.parse(stored.entry);
    entries.push({...row,approved:stored.approved,entry});
    const activity=grouped.get(change.project_id)!.activity;
    activity.push({id:change.id+":"+row.sequence,at:row.created_at,day,title:change.title,kind:entry.kind});
    activity.sort((a,b)=>b.at.localeCompare(a.at));
    if(activity.length>8)activity.pop();
    history.set(change.id,entries);
  }
  for(const change of requests){
    const project=grouped.get(change.project_id);
    if(!project)throw Error("Project unavailable");
    const {amount,status}=change;
    if(change.created_at)period(project.id,change.created_at).requests++;
    if(change.accepted&&change.issued_at){
      const elapsed=Date.parse(change.accepted)-Date.parse(change.issued_at);
      if(elapsed>=0)project.turnaround.push(elapsed);
    }
    if(status==="pending"&&!project.archived_at){
      const day=change.zone?calendarDay(change.zone,now):today;
      const active=change.issued_at&&!change.revoked_at&&change.expires&&change.expires>=day;
      if(active&&(change.quoteCurrency!==currency||change.quote===null||!Number.isSafeInteger(change.quote)||change.quote<0))
        throw Error("Invalid proposal value");
      project.pipeline.push({id:change.id,title:change.title,amount,review:!!change.analysis&&!change.decision,
        clarify:change.decision==="clarify",ambiguous:change.classification==="ambiguous",
        quote:active?change.quote:null,expiring:!!active&&Date.parse(change.expires!)-Date.parse(day)<7*86400000});
    }
    if(status==="pending")add(project.totals,{pending:amount});
    if(status==="approved"||status==="delivered"){
      const balance=reconcile(history.get(change.id)??[],amount,currency,date);
      const {invoiced,credited,received,outstanding,overdue}=balance;
      if(overdue)project.overdueInvoices.push({id:change.id,title:change.title,outstanding});
      add(project.totals,{approved:amount,delivered:status==="delivered"?amount:0,
        uninvoiced:date===today?amount-invoiced:0,invoiced,credited,received,outstanding,overdue:overdue?outstanding:0});
    }
    if(change.delay_days>0&&(status==="approved"||status==="pending"))project.impacts.push({id:change.id,title:change.title,status,delay_days:change.delay_days});
  }
  const totals=empty();
  for(const project of grouped.values()){
    add(project.totals,{budget:project.budget});
    add(totals,project.totals);
  }
  if(totals.invoiced!==totals.credited+totals.received+totals.outstanding)throw Error("Unbalanced ledger");
  const present=(t:Totals)=>({...t,uninvoiced:date===today?t.uninvoiced:null});
  return {currency,date,today,totals:present(totals),projects:[...grouped.values()].map(p=>({...p,totals:present(p.totals)}))};
}
export type Portfolio=ReturnType<typeof portfolio>;
