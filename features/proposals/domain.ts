import {z} from "zod";
import type {Estimate} from "@/features/commercial/pricing";

const paragraph=z.string().trim().min(1).max(1600);
export const terms=z.object({
  contact:z.string().trim().email().max(254),expires:z.string().date(),
  references:paragraph,exclusions:paragraph,assumptions:paragraph,payment:paragraph,
  schedule:paragraph,instructions:paragraph,
}).strict();
export type Terms=z.infer<typeof terms>;
export type Source={agency:string;brand:string;monogram:string;client:string;project:string;
  request:string;classification:string;currency:string};
export function draft(source:Source,details:Terms,estimate:Estimate["snapshot"],version:number,id:string,created:string){
  const {agency,brand,monogram,client,project,request,classification,currency}=source;
  const {lines,gross,minutes,discount,absorbed,net,tax,total}=estimate.totals;
  return {agency,brand,monogram,client,project,request,classification,currency,details,version,id,created,
    lines:lines.map(({description,pricing,minutes,price,gross})=>({description,pricing,minutes,price,gross})),
    gross,minutes,discount,absorbed,net,tax,total,delay:estimate.input.delayDays};
}
export type Proposal=ReturnType<typeof draft>;
export const labels={references:"Contract references",exclusions:"Exclusions",assumptions:"Assumptions",
  schedule:"Schedule impact",payment:"Payment terms",instructions:"Approval instructions"};

export type Issue={proposal_id:string;email:string;issued_at:string;zone:string;status:"issued"|"superseded"|"expired"|"revoked"|"approved"|"rejected"|"closed"};

export function differences(before:Proposal,after:Proposal){
  const fields=(p:Proposal)=>({
    Agency:p.agency,Client:p.client,Project:p.project,Request:p.request,Classification:p.classification,
    Contact:p.details.contact,Expiry:p.details.expires,
    ...Object.fromEntries(Object.entries(labels).map(([k,label])=>[label,p.details[k as keyof typeof labels]])),
    Deliverables:p.lines.map(l=>l.description+" · "+l.minutes+" min · "+p.currency+" "+(l.price/100).toFixed(2)+" "+l.pricing).join("\n"),
    Delay:p.delay+" days",Discount:(p.discount/100).toFixed(2),Absorbed:(p.absorbed/100).toFixed(2),
    Tax:(p.tax/100).toFixed(2),Total:p.currency+" "+(p.total/100).toFixed(2),
  });
  const a:Record<string,string>=fields(before),b:Record<string,string>=fields(after);
  return Object.keys(a).filter(k=>a[k]!==b[k]).map(k=>({label:k,before:a[k],after:b[k]}));
}

export type Feedback={sequence:number;action:string;message:string;created_at:string};
