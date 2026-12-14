"use client";

import type { ReactNode } from "react";
import { useCursorPage } from "@/hooks/use-cursor-page";
import { Button } from "@/components/ui/button";
import type { Change } from "@/lib/domain";

type Props = {
  query: string;
  count: number;
  renderTable: (changes: Change[]) => ReactNode;
};

export function RequestRegister({ query, count, renderTable }: Props) {
  const { status, stack, page, failed, navigate } = useCursorPage<Change>("/api/changes", query);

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
