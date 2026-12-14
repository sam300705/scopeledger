import { ApiError } from "./server";

// Keep the [createdAt, id] base64url wire format of the hardening branch.
export function boundary(raw: string) {
  try {
    if (!/^[\w-]{1,512}$/.test(raw)) throw new Error();
    const tuple = JSON.parse(atob(raw.replaceAll("-", "+").replaceAll("_", "/")));
    if (!Array.isArray(tuple) || tuple.length !== 2 ||
        typeof tuple[0] !== "string" || new Date(tuple[0]).toISOString() !== tuple[0] ||
        typeof tuple[1] !== "string" || !/^[\w-]{1,200}$/.test(tuple[1])) throw new Error();
    return tuple as [string, string];
  } catch {
    throw new ApiError(400, "Invalid cursor.");
  }
}

export function pageLimit(params: URLSearchParams) {
  const limit = Number(params.get("limit") ?? 50);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100)
    throw new ApiError(400, "Choose a page size between 1 and 100.");

  return limit;
}

export function pageResult<T extends {created_at: string; id: string}>(results: T[], limit: number) {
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
