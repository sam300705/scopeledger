import { authorize, db, failure } from "@/lib/server";
import { csvCell } from "@/lib/domain";

type Row = Record<string, unknown> & { id: string; created_at: string };
const pageSize = 100;

async function readPage(workspace: string, audit: boolean, through: number, after?: Row) {
  const selection = audit
    ? "e.id,e.entity_id,e.action,e.actor,e.detail,e.created_at FROM events e"
    : `e.id,p.name AS project,p.client,e.title,e.description,e.status,e.minutes,
       e.rate AS hourly_rate_minor_units,e.amount AS amount_minor_units,e.delay_days,
       e.due_date,e.approver,e.evidence,e.created_by,e.created_at,e.updated_at
       FROM changes e JOIN projects p ON p.id=e.project_id AND p.workspace_id=e.workspace_id`;
  const cursor = after ? [after.created_at, after.id] : [];
  const { results } = await db().prepare(
    `SELECT ${selection} WHERE e.workspace_id=? AND e.rowid<=?
     ${after ? "AND (e.created_at,e.id) > (?,?)" : ""}
     ORDER BY e.created_at,e.id LIMIT ?`
  ).bind(workspace, through, ...cursor, pageSize + 1).all<Row>();
  return results;
}

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const workspace = params.get("workspace") ?? "";
    const { w } = await authorize(workspace);
    const audit = params.get("type") === "audit";
    // Bound this download to rows present at start. Existing changes may still be updated.
    const last = await db().prepare(
      `SELECT max(rowid) AS last FROM ${audit ? "events" : "changes"} WHERE workspace_id=?`
    ).bind(workspace).first<{ last: number | null }>();
    const through = last?.last ?? 0;
    const first = await readPage(workspace, audit, through);
    const fields = first.length
      ? Object.keys(first[0]).filter(key => !audit || key !== "id")
      : ["No records"];
    const encoder = new TextEncoder();
    let after: Row | undefined;
    const stream = new ReadableStream<Uint8Array>({
      async pull(controller) {
        if (after) await authorize(workspace);
        const rows = after ? await readPage(workspace, audit, through, after) : first;
        const lines = after ? [] : ["\uFEFF" + [...fields, "currency"].map(csvCell).join(",")];
        for (const row of rows.slice(0, pageSize)) {
          lines.push([...fields.map(key => row[key]), w.currency].map(csvCell).join(","));
        }
        controller.enqueue(encoder.encode((after ? "\r\n" : "") + lines.join("\r\n")));
        if (rows.length <= pageSize) controller.close();
        else after = rows[pageSize - 1];
      },
    });
    return new Response(stream, {headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="scopeledger-${audit ? "audit" : "changes"}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    }});
  } catch (error) {
    return failure(error);
  }
}
