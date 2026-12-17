import {z} from "zod";

const amount=z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const reason=z.string().trim().min(1).max(300);
export const movement=z.discriminatedUnion("kind",[
  z.object({kind:z.literal("issue"),due:z.string().date(),reason}).strict(),
  z.object({kind:z.enum(["payment","refund","credit"]),amount,reason}).strict(),
  z.object({kind:z.literal("cancel"),reason}).strict(),
  z.object({kind:z.literal("reverse"),target:z.number().int().positive(),reason}).strict(),
]);
type Movement=z.infer<typeof movement>;
export type Posting={approved:number;currency:string;entry:Movement;sequence:number;created_at:string;actor:string};

export function reconcile(rows:Pick<Posting,"sequence"|"approved"|"currency"|"entry">[],approved:number,currency:string,today:string){
  let invoiced=0,received=0,credited=0,due="",invoice=0;
  const reversible=new Map<number,{cash:number;credit:number}>();
  for(const [index,row] of rows.entries()){
    if(row.sequence!==index+1||row.currency!==currency||row.approved!==approved)throw Error("Ledger mismatch");
    const e=row.entry;
    if(e.kind==="issue"){
      if(invoice||!Number.isSafeInteger(approved)||approved<=0)throw Error("Cannot issue invoice");
      invoiced=row.approved;
      due=e.due;
      invoice=row.sequence;
      continue;
    }
    if(!invoice)throw Error("No open invoice");
    if(e.kind==="cancel"){
      if(received)throw Error("Refund or reverse payments first");
      reversible.clear();
      invoice=invoiced=credited=0;
      due="";
      continue;
    }
    if(e.kind==="reverse"){
      const prior=reversible.get(e.target);
      if(!prior)throw Error("Cannot reverse this entry");
      received-=prior.cash;
      credited-=prior.credit;
      reversible.delete(e.target);
    }else{
      const cash=e.kind==="payment"?e.amount:e.kind==="refund"?-e.amount:0;
      const credit=e.kind==="credit"?e.amount:0;
      received+=cash;
      credited+=credit;
      reversible.set(row.sequence,{cash,credit});
    }
    if(received<0||credited<0||received>invoiced-credited)throw Error("Invalid balance");
  }
  const outstanding=invoiced-credited-received;
  return {sequence:rows.length,currency,approved,invoice,invoiced,credited,received,outstanding,due,
    overdue:outstanding>0&&due<today,reversible:[...reversible.keys()]};
}
