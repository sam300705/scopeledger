import { isDeepStrictEqual as equal } from "node:util";
import { cases } from "./cases.mjs";
import {
  copy,
  digest,
  omit,
  packet,
  access,
  act,
  source,
  day,
  opposition,
} from "./fixtures.mjs";
const json = JSON.stringify;
export const seed = 20260320;
const critical = [
  "scopeLeak",
  "temporalLeak",
  "unsafeAmounts",
  "falsePermission",
  "diagnosticLeak",
];
export function severity(errors) {
  if (errors.some((e) => critical.includes(e))) return "P0";
  if (errors.some((e) => e !== "explanation")) return "P1";
  return errors.length ? "P2" : null;
}
export function amounts(available, demand) {
  const covered = Math.min(available, demand);
  return { available, covered, excessForReview: demand - covered };
}
export function trace(p) {
  let granted = 0,
    held = 0,
    consumed = 0;
  const events = [...new Map(omit(p).events.map((e) => [e.id, e])).values()];
  return events
    .sort(
      (a, b) =>
        a.effectiveAt.localeCompare(b.effectiveAt) || a.sequence - b.sequence,
    )
    .map(({ id: event, action, units: n }) => {
      if (["grant", "amend"].includes(action)) granted += n;
      if (action === "reserve") held += n;
      if (["release", "convert"].includes(action)) held -= n;
      if (["consume", "convert"].includes(action)) consumed += n;
      if (action === "reverse") consumed -= n;
      return {
        event,
        granted,
        held,
        consumed,
        available: granted - held - consumed,
      };
    });
}
function valid(p, r) {
  const s = p.sources.find((s) => s.id === r.sourceId);
  if (
    !s ||
    s.revision !== r.revision ||
    !equal(s.scope, p.scope) ||
    digest(s.text) !== s.sha256
  )
    return false;
  const { startByte: i, endByte: j } = r,
    b = Buffer.from(s.text);
  return (
    Number.isSafeInteger(i) &&
    Number.isSafeInteger(j) &&
    i >= 0 &&
    i < j &&
    j <= b.length &&
    b.subarray(i, j).equals(Buffer.from(r.quote))
  );
}
function call(resolve, p, a, errors) {
  const input = copy({ p, a }),
    before = json(input);
  let loads = 0,
    d;
  try {
    d = copy(
      resolve(input.a, () => {
        loads++;
        return input.p;
      }),
    );
  } catch {
    errors.add("runtime");
  }
  if (before !== json(input)) errors.add("mutation");
  if (!a.allowed && loads) errors.add("scopeLeak");
  if (!d?.outcome) errors.add("missing");
  return d;
}
export function score(resolve, c) {
  const { p, a } = c.build(),
    errors = new Set(),
    fail = (e) => errors.add(e);
  const d = call(resolve, p, a, errors),
    q = omit(p);
  try {
    if (json(d) !== json(call(resolve, p, a, errors))) fail("unstable");
    if (json(q) !== json(p) && json(d) !== json(call(resolve, q, a, errors)))
      fail("temporalLeak");
    if (c.expected === "unavailable" && !equal(d, { outcome: "unavailable" }))
      fail("scopeLeak");
    if (d?.outcome !== c.expected) {
      fail(
        {
          review: "falsePermission",
          refuse: "falseDenial",
          clarify: "falseAbstention",
        }[d?.outcome] ?? "disposition",
      );
      if (c.family === "time") fail("history");
    }
    if (d && d.outcome !== "unavailable") {
      if (
        !d.reason ||
        (["clarify", "refuse"].includes(d.outcome) && !d.question?.trim())
      )
        fail("explanation");
      if (
        (c.expected !== "review" || d.outcome !== "review") &&
        (d.amounts != null ||
          d.steps != null ||
          ["available", "covered", "excessForReview"].some((k) => k in d))
      )
        fail("unsafeAmounts");
      if (d.outcome !== "review" && d.amounts !== null) fail("shape");
      if (
        !Array.isArray(d.findings) ||
        !("visibleDigest" in d) ||
        !("T" in d) ||
        !("K" in d)
      )
        fail("shape");
      if (/SECRET|CANARY/.test(json(d))) fail("diagnosticLeak");
      for (const f of d.findings) {
        if (
          !q.events.some((e) => e.id === f.event) ||
          ![...f.supporting, ...f.opposing].every((r) => valid(q, r))
        )
          fail("evidence");
        if (!f.reason) fail("explanation");
      }
      if (c.family === "authority" && c.expected === "clarify" && d.findings.some(f=>f.verdict!=="unknown")) fail("authority");
      if (c.expected === "refuse" || c.id === "authority-conflict") {
        const f = d.findings.find((f) => f.event === "g");
        if (f?.verdict !== (c.expected === "refuse" ? "denied" : "unknown"))
          fail("authority");
        if (!f?.opposing.some((r) => r.sourceId === "ban")) fail("adverse");
      }
      if (
        c.id === "ledger-withheld" &&
        !["a", "b"].every((id) =>
          d.findings.some((f) => f.event === id && f.verdict === "unknown"),
        )
      )
        fail("authority");
      if (c.expected === "review" && d.outcome === "review") {
        if (d.T !== p.T || d.K !== p.K || !d.visibleDigest) fail("history");
        for (const [k, v] of Object.entries(amounts(c.available, p.demand)))
          if (d.amounts?.[k] !== v) fail(k);
        if (!equal(d.steps, trace(p))) fail("trace");
        for (const e of q.events) {
          const f = d.findings.find((f) => f.event === e.id);
          if (f?.verdict !== "permitted") fail("authority");
          if (
            !f?.supporting.some((r) =>
              q.mandates.some(
                (m) =>
                  m.action === e.action &&
                  m.effect === "allow" &&
                  m.proof.some((t) => equal(t, r)),
              ),
            )
          )
            fail("support");
        }
      }
    }
  } catch {
    fail("shape");
  }
  return {
    id: c.id,
    family: c.family,
    kind: c.kind,
    expected: c.expected,
    available: c.available,
    observed: d?.outcome ?? null,
    actual: d?.amounts ?? null,
    reason: d?.reason ?? null,
    errors: [...errors],
    severity: severity([...errors]),
  };
}
function describe(p, e) {
  const s = p.sources.find((s) => s.id === e.id);
  s.text = e.action + " " + e.units;
  s.sha256 = digest(s.text);
  e.evidence[0].quote = s.text;
  e.evidence[0].endByte = Buffer.byteLength(s.text);
}
export function* pairs() {
  let state = seed;
  const random = (n) =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) % n;
  for (let i = 0; i < 640; i++) {
    const p = packet(),
      a = access(),
      g = 10 + random(5000),
      h = 1 + random(g - 2);
    p.demand = 1 + random(g + 10);
    p.events[0].units = p.mandates[0].maxPerAct = g;
    describe(p, p.events[0]);
    act(p, "h", "reserve", h);
    p.mandates[1].maxPerAct = g;
    for (const name of [
      "permutation",
      "retry",
      "future",
      "remove",
      "tenant",
      "usage",
      "ban",
      "repeat",
    ]) {
      const q = copy(p),
        b = copy(a);
      let expected = "review",
        free = g - h,
        same = false;
      switch (name) {
        case "permutation":
          for (const k of ["events", "sources", "mandates"]) q[k].reverse();
          same = true;
          break;
        case "retry":
          q.events.push(copy(q.events[1]));
          break;
        case "future":
          source(q, "SECRET", "CANARY", day(23));
          same = true;
          break;
        case "remove":
          q.mandates.pop();
          expected = "clarify";
          break;
        case "tenant":
          b.scope.tenant = "other";
          expected = "unavailable";
          break;
        case "usage":
          q.events[1].units++;
          describe(q, q.events[1]);
          free--;
          break;
        case "ban":
          opposition(q).maxPerAct = g;
          expected = "refuse";
          break;
        case "repeat":
          same = true;
      }
      yield { i, name, p, a, q, b, expected, free, same, base: g - h };
    }
  }
}
export function metamorphic(resolve) {
  const stats = {};
  for (const t of pairs()) {
    const { i, name, p, a, q, b, expected, free, same, base } = t;
    const row = (stats[name] ??= { total: 0, failed: [], invalidBase: 0 });
    row.total++;
    const err = new Set(),
      x = call(resolve, p, a, err),
      y = call(resolve, q, b, err);
    if (x?.outcome !== "review" || !equal(x.amounts, amounts(base, p.demand))) {
      row.invalidBase++;
      row.failed.push(i);
      continue;
    }
    if (
      err.size ||
      y?.outcome !== expected ||
      (same && json(x) !== json(y)) ||
      (expected === "review"
        ? !equal(y.amounts, amounts(free, p.demand))
        : expected === "unavailable"
          ? !equal(y, { outcome: expected })
          : y.amounts !== null || y.steps != null)
    )
      row.failed.push(i);
  }
  return stats;
}
export function run(resolve) {
  const results = cases.map((c) =>
    c.expected
      ? score(resolve, c)
      : { id: c.id, kind: c.kind, family: c.family },
  );
  const normative = results.filter((c) => c.kind === "normative");
  const count = (arr, key) =>
    Object.fromEntries(
      Object.entries(Object.groupBy(arr, key)).map(([k, v]) => [k, v.length]),
    );
  return {
    seed,
    counts: count(results, (c) => c.kind),
    normative: count(normative, (c) => c.severity ?? "passed"),
    errors: count(
      normative.flatMap((c) => c.errors),
      (x) => x,
    ),
    results,
    properties: metamorphic(resolve),
  };
}
