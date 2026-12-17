"use client";

import { useCursorPage } from "@/hooks/use-cursor-page";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuditEvent } from "@/lib/domain";

type Props = { timezone:string; workspace: string; entity?: string; query?:string };

export function ActivityLog({ workspace, entity, timezone, query }: Props) {
  const params = new URLSearchParams(query);
  params.set("workspace",workspace);
  if (entity) params.set("entity", entity);
  const { status, stack: pages, page, failed, navigate } =
    useCursorPage<AuditEvent>("/api/events", params.toString());

  return <section className={entity ? "" : "panel audit-panel"} aria-label="Activity history">
    <p ref={status} tabIndex={-1} role="status" className="p-4 text-sm">
      {failed ? "Could not load history." : !page ? "Loading history…" :
        page.items.length ? `Page ${pages.length} · ${page.items.length} ${page.items.length === 1 ? "event" : "events"}` : "No activity yet."}
    </p>
    {failed && <Button onClick={() => navigate(pages)}>Retry</Button>}
    {page?.items.map(event => (
      <div key={event.id} className={entity ? "detail-event" : "audit-row"}>
        {!entity && <div className="activity-icon"><History size={17} aria-hidden /></div>}
        <div>
          <strong>{event.action}</strong>
          <p>{event.detail}</p>
          <small>{event.actor}</small>
        </div>
        <time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString(undefined,{timeZone:timezone})}</time>
      </div>
    ))}
    {(pages.length > 1 || page?.next_cursor) &&
      <div className="flex flex-wrap gap-2 p-4">
        <Button variant="outline" disabled={pages.length === 1 || (!page && !failed)}
          onClick={() => navigate(pages.slice(0, -1))}>Newer events</Button>
        <Button variant="outline" disabled={!page?.next_cursor}
          onClick={() => page?.next_cursor && navigate([...pages, page.next_cursor])}>Older events</Button>
      </div>}
  </section>;
}
