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
