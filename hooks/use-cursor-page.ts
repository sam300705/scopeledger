"use client";

import { useEffect, useRef, useState } from "react";

type Page<T> = { items: T[]; next_cursor: string | null };

// Key the consumer by query so filters and workspace switches start at page one.
export function useCursorPage<T>(path: string, query: string) {
  const status = useRef<HTMLParagraphElement>(null);
  const [stack, setStack] = useState([""]);
  const [page, setPage] = useState<Page<T>>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const cursor = stack.at(-1);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(query);
    if (cursor) params.set("cursor", cursor);
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(path + "?" + params, {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) throw new Error();
        const result = await response.json() as Page<T>;
        if (!controller.signal.aborted) setPage(result);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }, params.get("search") && !cursor ? 200 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [path, query, cursor, attempt]);

  function navigate(next: string[]) {
    status.current?.focus();
    setPage(undefined);
    setFailed(false);
    setStack(next);
    setAttempt(value => value + 1);
  }

  return { status, stack, page, failed, navigate };
}
