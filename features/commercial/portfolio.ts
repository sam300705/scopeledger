import {movement,reconcile,} from "./ledger";
import {calendarDay} from "@/lib/calendar";

export type ProjectRow={id:string;name:string;budget:number;due_date:string};
export type RequestRow={id:string;project_id:string;title:string;status:string;amount:number;delay_days:number};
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

export function portfolio(projects:ProjectRow[],requests:RequestRow[],rows:LedgerRow[],currency:string,zone:string,date:string,today:string){
  const grouped=new Map(projects.map(p=>[p.id,{...p,totals:empty(),impacts:[] as RequestRow[]}]));
  const byId=new Map(requests.map(c=>[c.id,c]));
  const history=new Map<string,Parameters<typeof reconcile>[0]>();
  for(const row of rows){
    const change=byId.get(row.change_id);
    if(!change||change.project_id!==row.project_id||row.currency!==currency||
      !["approved","delivered"].includes(change.status))throw Error("Ledger conflict");
    if(calendarDay(zone,new Date(row.created_at))>date)continue;
    const entries=history.get(change.id)??[];
    const stored=JSON.parse(row.entry);
    entries.push({...row,approved:stored.approved,entry:movement.parse(stored.entry)});
    history.set(change.id,entries);
  }
  for(const change of requests){
    const project=grouped.get(change.project_id);
    if(!project)throw Error("Project unavailable");
    const {amount,status}=change;
    if(status==="pending")add(project.totals,{pending:amount});
    if(status==="approved"||status==="delivered"){
      const balance=reconcile(history.get(change.id)??[],amount,currency,date);
      const {invoiced,credited,received,outstanding,overdue}=balance;
      add(project.totals,{approved:amount,delivered:status==="delivered"?amount:0,
        uninvoiced:date===today?amount-invoiced:0,invoiced,credited,received,outstanding,overdue:overdue?outstanding:0});
    }
    if(change.delay_days>0&&(status==="approved"||status==="pending"))project.impacts.push(change);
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
