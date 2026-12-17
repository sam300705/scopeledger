import {eventFilters} from "./query";
import { boundary, pageLimit, pageResult } from "@/lib/pagination";
import { authorize, db } from "@/lib/server";
import type { AuditEvent } from "@/lib/domain";

export type HistoryPage = {
  items: AuditEvent[];
  has_more: boolean;
  next_cursor: string | null;
};

export async function readHistory(params: URLSearchParams): Promise<HistoryPage> {
  const workspace = params.get("workspace") ?? "";
  await authorize(workspace);
  const limit = pageLimit(params);
  const {filters,values}=eventFilters(params,workspace);
  const cursor = params.get("cursor");
  if (cursor !== null) {
    filters.push("(created_at, id) < (?, ?)");
    values.push(...boundary(cursor));
  }
  const { results } = await db().prepare(
    `SELECT id, entity_id, action, actor, detail, created_at FROM events
     WHERE ${filters.join(" AND ")} ORDER BY created_at DESC, id DESC LIMIT ?`
  ).bind(...values, limit + 1).all<AuditEvent>();
  return pageResult(results, limit);
}
