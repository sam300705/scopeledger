import {db} from "../../lib/database";
import {calendarDay} from "../../lib/calendar";
import {reconcile,movement} from "../commercial/ledger";

type Workspace={id:string;timezone:string;currency:string};
type Row={change_id:string;sequence:number;currency:string;amount:number;entry:string};
export type Reminder={id:string;topic:string;entity:string};

export async function reminders(w:Workspace,now:number){
  const result:Reminder[]=[];
  const today=calendarDay(w.timezone,new Date(now));
  const pending=await db().prepare(`SELECT c.id FROM changes c JOIN projects p ON p.id=c.project_id
    WHERE c.workspace_id=? AND c.status='pending' AND p.archived_at IS NULL AND c.created_at<=?
    AND NOT EXISTS(SELECT 1 FROM analysis_runs a JOIN analysis_reviews r ON r.analysis_id=a.id
      WHERE a.change_id=c.id AND a.sequence=(SELECT max(sequence) FROM analysis_runs WHERE change_id=c.id))`)
    .bind(w.id,new Date(now-86400000).toISOString()).all<{id:string}>();
  for(const row of pending.results)result.push({id:"review:"+row.id,entity:row.id,topic:"Review pending"});
  const offers=await db().prepare(`SELECT i.proposal_id,i.expires,i.zone FROM proposal_issues i JOIN changes c ON c.id=i.change_id
    JOIN projects p ON p.id=c.project_id WHERE c.workspace_id=? AND c.status='pending' AND p.archived_at IS NULL
    AND i.revoked_at IS NULL AND i.sequence=(SELECT max(sequence) FROM proposal_issues WHERE change_id=c.id)`)
    .bind(w.id).all<{proposal_id:string;expires:string;zone:string}>();
  for(const offer of offers.results){
    const days=(Date.parse(offer.expires)-Date.parse(calendarDay(offer.zone,new Date(now))))/86400000;
    if(days>=0&&days<=2)result.push({id:"expiry:"+offer.proposal_id,entity:offer.proposal_id,topic:"Proposal expiring"});
  }
  const ledger=await db().prepare(`SELECT l.change_id,l.sequence,l.currency,l.entry,c.amount FROM ledger l
    JOIN changes c ON c.id=l.change_id AND c.workspace_id=l.workspace_id
    WHERE l.workspace_id=? ORDER BY l.change_id,l.sequence`).bind(w.id).all<Row>();
  const groups=new Map<string,Row[]>();
  for(const row of ledger.results){
    const entries=groups.get(row.change_id)??[];
    entries.push(row);groups.set(row.change_id,entries);
  }
  for(const [id,rows] of groups){
    const balance=reconcile(rows.map(r=>{
      const stored=JSON.parse(r.entry);
      return {sequence:r.sequence,currency:r.currency,approved:stored.approved,entry:movement.parse(stored.entry)};
    }),rows[0].amount,w.currency,today);
    if(!balance.outstanding||balance.due>today)continue;
    const topic=balance.overdue?"Payment overdue":"Invoice due";
    result.push({id:(balance.overdue?"overdue:":"due:")+id+":"+balance.invoice,entity:id,topic});
  }
  return result;
}

export async function schedule(now=Date.now()){
  const workspaces=await db().prepare(`SELECT w.id,w.timezone,w.currency FROM workspaces w
    LEFT JOIN notification_preferences n ON n.workspace_id=w.id
    WHERE w.archived_at IS NULL AND coalesce(n.reminders,1)=1`).all<Workspace>();
  let created=0;
  for(const w of workspaces.results){
    const rows=await reminders(w,now);
    for(let start=0;start<rows.length;start+=40){
      const batch=await db().batch(rows.slice(start,start+40).map(r=>db().prepare(`INSERT OR IGNORE INTO notifications
        (id,workspace_id,entity_id,topic,created_at) VALUES(?,?,?,?,?)`).bind(r.id,w.id,r.entity,r.topic,new Date(now).toISOString())));
      for(const result of batch)created+=result.meta.changes;
    }
  }
  return created;
}
