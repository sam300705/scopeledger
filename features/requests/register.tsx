"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Change } from "@/lib/domain";

type Page = { items: Change[]; next_cursor: string | null };

type Props = {
  query: string;
  count: number;
  renderTable: (changes: Change[]) => ReactNode;
};

export function RequestRegister({ query, count, renderTable }: Props) {
  const [stack, setStack] = useState([""]);
  const [page, setPage] = useState<Page>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const status = useRef<HTMLParagraphElement>(null);
  const cursor = stack.at(-1);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(query);
    if (cursor) params.set("cursor", cursor);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/changes?" + params, {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) throw new Error();
        const result = await response.json() as Page;
        if (!controller.signal.aborted) setPage(result);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }, params.get("search") && !cursor ? 200 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, cursor, attempt]);

  function navigate(next: string[]) {
    status.current?.focus();
    setPage(undefined);
    setFailed(false);
    setStack(next);
    setAttempt(value => value + 1);
  }

  return <>
    <p className="px-4 py-3 text-sm" tabIndex={-1} role="status" ref={status}>
      {failed ? "Could not load requests." : !page ? "Loading requests…" :
        page.items.length ? `Page ${stack.length} · Showing ${page.items.length} of ${count} workspace requests` :
        count ? "No matching requests. Try another status, project or search term." :
        "Create a request when a client asks for work beyond the original scope."}
    </p>
    {failed && <Button onClick={() => navigate(stack)}>Retry</Button>}
    {!!page?.items.length && renderTable(page.items)}
    <div className="table-footer">
      {(stack.length > 1 || page?.next_cursor) && <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={stack.length === 1 || (!page && !failed)}
          onClick={() => navigate(stack.slice(0, -1))}>Newer requests</Button>
        <Button variant="outline" disabled={!page?.next_cursor}
          onClick={() => page?.next_cursor && navigate([...stack, page.next_cursor])}>Older requests</Button>
      </div>}
      <span>Values exclude taxes and third-party costs.</span>
    </div>
  </>;
}
