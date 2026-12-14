"use client";

import { useEffect, useRef, useState } from "react";
import { History } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HistoryPage } from "./history";

type Props = { workspace: string; entity?: string };

export function ActivityLog({ workspace, entity }: Props) {
  const status = useRef<HTMLParagraphElement>(null);
  const [pages, setPages] = useState([""]);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState<HistoryPage>();
  const [failed, setFailed] = useState(false);
  const cursor = pages.at(-1);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ workspace });
    if (entity) params.set("entity", entity);
    if (cursor) params.set("cursor", cursor);
    fetch("/api/events?" + params, { signal: controller.signal, cache: "no-store" })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.json() as Promise<HistoryPage>;
      })
      .then(result => {
        if (!controller.signal.aborted) setPage(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [workspace, entity, cursor, attempt]);

  function navigate(next: string[]) {
    status.current?.focus();
    setPage(undefined);
    setFailed(false);
    setPages(next);
    setAttempt(value => value + 1);
  }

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
        <time dateTime={event.created_at}>{new Date(event.created_at).toLocaleString()}</time>
      </div>
    ))}
    {(pages.length > 1 || page?.has_more) &&
      <div className="flex flex-wrap gap-2 p-4">
        <Button variant="outline" disabled={pages.length === 1 || (!page && !failed)}
          onClick={() => navigate(pages.slice(0, -1))}>Newer events</Button>
        <Button variant="outline" disabled={!page?.next_cursor}
          onClick={() => page?.next_cursor && navigate([...pages, page.next_cursor])}>Older events</Button>
      </div>}
  </section>;
}
