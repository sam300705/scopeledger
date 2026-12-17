import {DatabaseSync} from "node:sqlite";
import {pathToFileURL} from "node:url";

// Compare offline SQLite snapshots. Never write to either file or print personal data.
export function reconcileRestore(reference,restored){
  const current=new DatabaseSync(reference,{readOnly:true});
  try{
    const candidate=new DatabaseSync(restored,{readOnly:true});
    try{
      for(const db of [current,candidate]){
        db.exec("PRAGMA trusted_schema=OFF; PRAGMA query_only=ON; BEGIN");
        if(db.prepare("PRAGMA quick_check").get().quick_check!=="ok")throw Error("Invalid snapshot");
      }
      const counts={
        foreignKeyErrors:candidate.prepare("SELECT count(*) n FROM pragma_foreign_key_check").get().n,
        restoredSessions:candidate.prepare("SELECT count(*) n FROM sessions").get().n,
        restoredAccounts:0,restoredDocuments:0,missingRemovalRecords:0,holdConflicts:0,
        missingClosures:0,revocationConflicts:0,missingResponses:0,missingLedgerEntries:0
      };
      const exists=sql=>{
        const statement=candidate.prepare(sql);
        return (...values)=>Boolean(statement.get(...values));
      };
      const active=exists("SELECT 1 FROM users WHERE id=? AND (issuer<>'closed' OR subject<>id OR email<>'closed-'||id||'@invalid.invalid' OR display_name IS NOT NULL)");
      const closed=exists("SELECT 1 FROM closed_accounts WHERE user_id=? AND request_id=?");
      for(const row of current.prepare("SELECT user_id,request_id FROM closed_accounts").iterate()){
        if(active(row.user_id))counts.restoredAccounts++;
        if(!closed(row.user_id,row.request_id))counts.missingClosures++;
      }
      const original=exists("SELECT 1 FROM contract_sources WHERE id=?");
      const removed=exists("SELECT 1 FROM retired_sources WHERE id=? AND sha256=?");
      for(const row of current.prepare("SELECT id,sha256 FROM retired_sources").iterate()){
        if(original(row.id))counts.restoredDocuments++;
        if(!removed(row.id,row.sha256))counts.missingRemovalRecords++;
      }
      const held=exists("SELECT 1 FROM project_holds WHERE project_id=? AND active=1 AND revision>=?");
      for(const row of current.prepare("SELECT project_id,revision FROM project_holds WHERE active=1").iterate()){
        if(!held(row.project_id,row.revision))counts.holdConflicts++;
      }
      const available=exists("SELECT 1 FROM proposal_issues WHERE proposal_id=? AND revoked_at IS NULL");
      for(const row of current.prepare("SELECT proposal_id FROM proposal_issues WHERE revoked_at IS NOT NULL").iterate()){
        if(available(row.proposal_id))counts.revocationConflicts++;
      }
      const response=exists("SELECT 1 FROM proposal_responses WHERE id=? AND proposal_id=? AND action=? AND sequence=?");
      for(const row of current.prepare("SELECT id,proposal_id,action,sequence FROM proposal_responses").iterate()){
        if(!response(row.id,row.proposal_id,row.action,row.sequence))counts.missingResponses++;
      }
      const entry=exists("SELECT 1 FROM ledger WHERE id=? AND change_id=? AND currency=? AND entry=? AND sequence=?");
      for(const row of current.prepare("SELECT id,change_id,currency,entry,sequence FROM ledger").iterate()){
        if(!entry(row.id,row.change_id,row.currency,row.entry,row.sequence))counts.missingLedgerEntries++;
      }
      return {requiresReview:Object.values(counts).some(n=>n>0),counts};
    }finally{candidate.close();}
  }finally{current.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length!==4)throw Error("Expected current and restored SQLite file paths");
  const result=reconcileRestore(process.argv[2],process.argv[3]);
  console.log(JSON.stringify(result,null,2));
  if(result.requiresReview)process.exitCode=1;
}
