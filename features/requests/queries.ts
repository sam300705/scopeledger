import {calendarDay} from "@/lib/calendar";
import { ApiError, authorize, db } from "@/lib/server";
import { boundary, pageLimit, pageResult } from "@/lib/pagination";
import type { Change } from "@/lib/domain";
import { z } from "zod";

const filterSchema = z.object({
  status: z.enum(["all", "pending", "approved", "delivered", "withdrawn", "rejected", "overdue"]).default("all"),
  project: z.string().min(1).max(160).optional(),
  search: z.string().max(160).default(""),
});

export async function listChanges(params: URLSearchParams) {
  const workspace = params.get("workspace") ?? "";
  const {w}=await authorize(workspace);
  const limit = pageLimit(params);
  const { status, project, search } = filterSchema.parse(Object.fromEntries(params));
  const filters = ["c.workspace_id = ?"];
  const values = [workspace];
  if (project && project !== "all") {
    filters.push("c.project_id = ?");
    values.push(project);
  }
  if (status === "overdue") {
    filters.push("c.status = 'pending' AND c.due_date < ?");
    values.push(calendarDay(w.timezone));
  } else if (status !== "all") {
    filters.push("c.status = ?");
    values.push(status);
  }
  if (search) {
    filters.push("instr(lower(c.title || ' ' || p.client),lower(?)) > 0");
    values.push(search);
  }
  const cursor = params.get("cursor");
  if (cursor !== null) {
    filters.push("(c.created_at,c.id) < (?,?)");
    values.push(...boundary(cursor));
  }
  const { results } = await db().prepare(
    `SELECT c.* FROM changes c JOIN projects p
      ON p.workspace_id = c.workspace_id AND p.id = c.project_id
      WHERE ${filters.join(" AND ")}
      ORDER BY c.created_at DESC,c.id DESC LIMIT ?`
  ).bind(...values, limit + 1).all<Change>();
  return pageResult(results, limit);
}

// Include this query in the same D1 batch as the five upcoming decisions.
export function dashboardStatement(workspace: string,timezone="UTC") {
  if (!workspace) throw new ApiError(400, "Workspace is required.");
  const today = calendarDay(timezone);
  return db().prepare(`SELECT project_id, count(*) AS count,
    count(*) FILTER (WHERE status='pending') AS pendingCount,
    coalesce(sum(amount) FILTER (WHERE status='pending'),0) AS pendingAmount,
    coalesce(sum(amount) FILTER (WHERE status IN ('approved','delivered')),0) AS approvedAmount,
    coalesce(sum(minutes) FILTER (WHERE status IN ('pending','approved','delivered')),0) AS minutes,
    count(*) FILTER (WHERE status='pending' AND due_date < ?) AS overdueCount,
    coalesce(sum(amount) FILTER (WHERE status='pending' AND due_date < ?),0) AS overdueAmount
    FROM changes WHERE workspace_id=? GROUP BY project_id`).bind(today,today,workspace);
}
