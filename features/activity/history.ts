import { ApiError, authorize, db } from "@/lib/server";
import type { AuditEvent } from "@/lib/domain";

export type HistoryPage = {
  items: AuditEvent[];
  has_more: boolean;
  next_cursor: string | null;
};

// Keep the [createdAt, id] base64url wire format of the hardening branch.
function boundary(raw: string) {
  try {
    if (!/^[\w-]{1,512}$/.test(raw)) throw new Error();
    const tuple = JSON.parse(atob(raw.replaceAll("-", "+").replaceAll("_", "/")));
    if (!Array.isArray(tuple) || tuple.length !== 2 ||
        typeof tuple[0] !== "string" || new Date(tuple[0]).toISOString() !== tuple[0] ||
        typeof tuple[1] !== "string" || !/^[\w-]{1,200}$/.test(tuple[1])) throw new Error();
    return tuple as [string, string];
  } catch {
    throw new ApiError(400, "Invalid history cursor.");
  }
}

export async function readHistory(params: URLSearchParams): Promise<HistoryPage> {
  const workspace = params.get("workspace") ?? "";
  await authorize(workspace);
  const limit = Number(params.get("limit") ?? 50);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100)
    throw new ApiError(400, "Choose a page size between 1 and 100.");

  const filters = ["workspace_id = ?"];
  const values = [workspace];
  const entity = params.get("entity");
  if (entity !== null) {
    if (!entity || entity.length > 200) throw new ApiError(400, "Invalid entity.");
    filters.push("entity_id = ?");
    values.push(entity);
  }
  const cursor = params.get("cursor");
  if (cursor !== null) {
    filters.push("(created_at, id) < (?, ?)");
    values.push(...boundary(cursor));
  }
  const { results } = await db().prepare(
    `SELECT id, entity_id, action, actor, detail, created_at FROM events
     WHERE ${filters.join(" AND ")} ORDER BY created_at DESC, id DESC LIMIT ?`
  ).bind(...values, limit + 1).all<AuditEvent>();
  const items = results.slice(0, limit);
  const last = items.at(-1);
  const more = results.length > limit;
  return {
    items,
    has_more: more,
    next_cursor: more && last
      ? btoa(JSON.stringify([last.created_at, last.id]))
          .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
      : null,
  };
}
