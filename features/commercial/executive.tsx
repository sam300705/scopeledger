import type {Portfolio} from "./portfolio";

type Projects=Portfolio["projects"];

export function Executive({projects,format,today}:{projects:Projects;format:Intl.NumberFormat;today:string}){
  const money=(amount:number)=>format.format(amount/100);
  const rows=projects.flatMap(p=>p.pipeline.map(c=>({...c,project:p.name})));
  const active=projects.filter(p=>!p.archived_at).length;
  const duration=projects.flatMap(p=>p.turnaround);
  const trends:Projects[number]["trends"]={};
  for(const p of projects)for(const [month,source] of Object.entries(p.trends)){
    const bucket=trends[month]??={requests:0,reviews:0,corrections:0};
    bucket.requests+=source.requests;
    bucket.reviews+=source.reviews;
    bucket.corrections+=source.corrections;
  }
  const months=Object.keys(trends).sort().reverse();
  const previous=(month:string)=>{
    const d=new Date(month+"-01T00:00:00Z");
    d.setUTCMonth(d.getUTCMonth()-1);
    return d.toISOString().slice(0,7);
  };
  const last=previous(today.slice(0,7)),prior=previous(last);
  const peak=Math.max(1,...months.map(m=>trends[m].requests));
  const groups=[
    ["Awaiting review",rows.filter(c=>c.review)],
    ["Ambiguous",rows.filter(c=>c.ambiguous)],
    ["Clarification",rows.filter(c=>c.clarify)],
    ["Expiring within 7 days",rows.filter(c=>c.expiring)],
    ["Pending client approvals",rows.filter(c=>c.quote!==null)],
    ["Unquoted estimates",rows.filter(c=>c.quote===null)],
  ] as const;
  return <section className="space-y-3 [overflow-wrap:anywhere]">
    <h3 className="font-semibold">Current pipeline · {active} active {active===1?"project":"projects"}</h3>
    <p className="text-sm">Pending requests on active projects. Review categories may overlap. Quoted values use the latest valid issue including tax. Unquoted values use request estimates.</p>
    <div className="grid items-start gap-2 sm:grid-cols-2">
      {groups.map(([label,items])=><details key={label} className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">{label} · {items.length}
          {(label==="Pending client approvals"||label==="Unquoted estimates")&&
            <strong className="block text-lg">{money(items.reduce((n,c)=>n+(c.quote??c.amount),0))}</strong>}
        </summary>
        {!items.length&&<p className="mt-2">No matching requests.</p>}
        {items.map(c=><p key={c.id} className="mt-2 border-t pt-2">{c.project} · {c.title} · {c.quote===null?"Estimate":"Quote"} {money(c.quote??c.amount)}</p>)}
      </details>)}
    </div>
    <p className="text-sm">Mean time from issue to portal approval · {duration.length
      ?(duration.reduce((a,b)=>a+b,0)/duration.length/3600000).toFixed(1)+" hours ("+duration.length+" approvals)"
      :"No recorded portal approvals"}</p>
    <details>
      <summary className="cursor-pointer font-medium">Monthly requests and human corrections</summary>
      <p className="my-2 text-sm">Months with recorded activity, including archived work. Reviews use their decision date. The current month may be incomplete.</p>
      {trends[last]&&trends[prior]&&<p className="my-2 font-medium">
        Request volume · {prior} to {last} · {trends[prior].requests} → {trends[last].requests}
        {trends[last].reviews>0&&trends[prior].reviews>0&&
          " · Correction rate "+[prior,last].map(m=>(100*trends[m].corrections/trends[m].reviews).toFixed(1)+"%").join(" → ")}
      </p>}
      {!months.length&&<p>No activity recorded.</p>}
      {months.map(month=>{
        const t=trends[month];
        return <div className="py-2 text-sm" key={month}>
          {month} · {t.requests} requests · {t.corrections} corrections in {t.reviews} reviews
          <div className="mt-1 h-2 rounded bg-muted"><div className="h-full rounded bg-emerald-700" style={{width:100*t.requests/peak+"%"}}/></div>
        </div>;
      })}
    </details>
  </section>;
}
