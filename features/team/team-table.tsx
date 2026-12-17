"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCursorPage } from "@/hooks/use-cursor-page";
import type { Member } from "@/lib/domain";

type Props = {
  workspace: string;
  ownerEmail?: string;
  onRole: (email: string, role: string) => void;
  busy: boolean;
  onTransfer?: (id:string,email:string)=>void;
  onRemove: (email: string) => void;
};

const permissions = {
  owner: "Workspace administration and all actions",
  editor: "Create projects, request changes, record delivery",
  reviewer: "Record approvals and declines",
  viewer: "Read and export records",
};

export function TeamTable({workspace, ownerEmail, onTransfer, onRemove, onRole, busy}: Props) {
  const {status, stack, page, failed, navigate} = useCursorPage<Member>(
    "/api/members", new URLSearchParams({workspace}).toString()
  );
  return <section className="panel">
    <p ref={status} tabIndex={-1} role="status" className="p-4 text-sm">
      {failed ? "Could not load teammates." : !page ? "Loading teammates…" :
        page.items.length ? `Team access · Page ${stack.length}` : "No additional teammates."}
    </p>
    {failed && <Button onClick={() => navigate(stack)}>Retry</Button>}
    <Table className="member-table">
      <TableHeader><TableRow>
        <TableHead>Teammate</TableHead><TableHead>Role</TableHead><TableHead>Access</TableHead>
        <TableHead><span className="sr-only">Actions</span></TableHead>
      </TableRow></TableHeader>
      <TableBody>
        {ownerEmail && stack.length === 1 && <TableRow>
          <TableCell>{ownerEmail} <span className="subline">(you)</span></TableCell>
          <TableCell>Owner</TableCell><TableCell>{permissions.owner}</TableCell><TableCell/>
        </TableRow>}
        {page?.items.map(member => <TableRow key={member.id}>
          <TableCell>{member.email}</TableCell>
          <TableCell className="capitalize">{ownerEmail ?
            <select aria-label={`Role for ${member.email}`} className="rounded-md border p-2" disabled={busy}
              value={member.role} onChange={event=>onRole(member.email,event.target.value)}>
              <option value="editor">Editor</option>
              <option value="reviewer">Reviewer</option>
              <option value="viewer">Viewer</option>
            </select> : member.role}</TableCell>
          <TableCell>{permissions[member.role]}</TableCell>
          <TableCell>{onTransfer && <Button disabled={busy} variant="outline" onClick={()=>{
            if(window.confirm(`Transfer ownership to ${member.email}? You will become an editor and lose team administration rights.`)){
              onTransfer(member.id,member.email);
            }
          }}>Transfer ownership</Button>}
          {ownerEmail && <Button disabled={busy} variant="ghost" size="icon"
            aria-label={`Remove ${member.email}`} onClick={() => onRemove(member.email)}>
            <Trash2 size={16}/>
          </Button>}</TableCell>
        </TableRow>)}
      </TableBody>
    </Table>
    {(stack.length > 1 || page?.next_cursor) && <div className="flex gap-2 p-4">
      <Button variant="outline" disabled={stack.length === 1 || (!page && !failed)}
        onClick={() => navigate(stack.slice(0,-1))}>Previous page</Button>
      <Button variant="outline" disabled={!page?.next_cursor}
        onClick={() => page?.next_cursor && navigate([...stack,page.next_cursor])}>Next page</Button>
    </div>}
  </section>;
}
