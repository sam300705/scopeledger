import {z} from "zod";

export const scenarios=["Standard","Discounted","Goodwill","Partially absorbed","Partial implementation","Phased","Negotiated"] as const;
const money=z.number().int().min(0).max(100_000_000_000);
const basisPoints=z.number().int().min(0).max(10000);
const line=z.object({
  description:z.string().trim().min(1).max(400),
  pricing:z.enum(["hourly","fixed"]),
  minutes:z.number().int().min(0).max(600000),
  price:money,
  costRate:money,
  expenses:money,
}).strict().refine(v=>v.pricing==="fixed"||v.minutes>0,"Hourly items require positive effort.");
export const estimateInput=z.object({
  scenario:z.enum(scenarios),
  lines:z.array(line).min(1).max(24),
  taxBps:basisPoints,
  discountBps:basisPoints,
  absorbed:money,
  delayDays:z.number().int().min(0).max(3650),
  schedule:z.string().trim().max(600),
}).strict();
export type EstimateInput=z.infer<typeof estimateInput>;
export type Line=EstimateInput["lines"][number];

function prorate(value:number,numerator:number,denominator:number){
  const product=BigInt(value)*BigInt(numerator);
  const result=Number((product+BigInt(denominator/2))/BigInt(denominator));
  if(!Number.isSafeInteger(result))throw Error("Amount too large");
  return result;
}

export function parseMoney(text:string){
  const match=/^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if(!match)throw Error("Enter a nonnegative amount with at most two decimal places.");
  return Number(match[1])*100+Number((match[2]??"").padEnd(2,"0"));
}

export function calculate(input:EstimateInput,budget:number){
  const data=estimateInput.parse(input);
  money.parse(budget);
  const lines=data.lines.map(row=>({...row,
    gross:row.pricing==="fixed"?row.price:prorate(row.price,row.minutes,60),
    labor:prorate(row.costRate,row.minutes,60),
  }));
  const sum=(key:"minutes"|"labor"|"expenses"|"gross")=>lines.reduce((n,row)=>{
    const total=n+row[key];
    if(!Number.isSafeInteger(total)||total>1_000_000_000_000)throw Error("Estimate exceeds the supported total.");
    return total;
  },0);
  const gross=sum("gross"),labor=sum("labor"),expenses=sum("expenses");
  const discount=prorate(gross,data.discountBps,10000);
  const absorbed=data.scenario==="Goodwill"?gross-discount:data.absorbed;
  const net=gross-discount-absorbed;
  if(net<0)throw Error("Absorbed work cannot exceed the discounted price.");
  const tax=prorate(net,data.taxBps,10000);
  const profit=net-labor-expenses;
  const marginBps=net?Math.sign(profit)*prorate(Math.abs(profit),10000,net):null;
  return {lines,gross,minutes:sum("minutes"),labor,expenses,discount,absorbed,net,tax,total:net+tax,
    profit,marginBps,budget,revised:budget+net,unquoted:discount+absorbed};
}
export type Totals=ReturnType<typeof calculate>;
export type Estimate={id:string;sequence:number;currency:string;review_id:string|null;baseline_id:string|null;created_at:string;
  snapshot:{input:EstimateInput;totals:Totals}};
