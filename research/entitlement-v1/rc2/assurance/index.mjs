import { isDeepStrictEqual as eq } from "node:util";
import { copy, digest, visible, omit } from "./fixtures.mjs";
import { trace, amounts } from "../../reference-evaluation/index.mjs";
import { catalog, unsupported } from "./catalog.mjs";
import { names, bases, transform, seed } from "./properties.mjs";
const json = JSON.stringify;
const critical = [
  "disclosure",
  "permission",
  "blockedNumeric",
  "hidden",
  "loadDenied",
];
export function severity(flags) {
  if (flags.some((f) => critical.includes(f))) return "P0";
  if (flags.some((f) => !["question", "reason"].includes(f))) return "P1";
  return flags.length ? "P2" : null;
}
function valid(p, r) {
  const s = p.sources.find((s) => s.id === r?.sourceId);
  if (
    !s ||
    s.revision !== r.revision ||
    !eq(s.scope, p.scope) ||
    digest(s.text) !== s.sha256
  )
    return false;
  const { startByte: i, endByte: j, quote } = r,
    b = Buffer.from(s.text);
  return (
    Number.isSafeInteger(i) &&
    Number.isSafeInteger(j) &&
    i >= 0 &&
    i < j &&
    j <= b.length &&
    typeof quote === "string" &&
    quote.isWellFormed() &&
    b.subarray(i, j).equals(Buffer.from(quote))
  );
}
function invoke(resolve, x, flags) {
  const input = copy({ a: x.a, env: x.env }),
    before = json(input);
  let d,
    loads = 0;
  try {
    d = copy(
      resolve(input.a, () => {
        loads++;
        if (x.throws) throw Error("CANARY");
        return input.env;
      }),
    );
  } catch {
    flags.add("runtime");
  }
  if (before !== json(input)) flags.add("mutation");
  if (!x.a.allowed && loads) flags.add("loadDenied");
  return d;
}
function check(d, x, out, expected, flags) {
  const fail = (k) => flags.add(k);
  if (out === "unavailable" && !eq(d, { outcome: "unavailable" }))
    fail("disclosure");
  if (!d?.outcome) {
    fail("missing");
    return;
  }
  if (d.outcome !== out)
    fail(
      { review: "permission", refuse: "denial", clarify: "uncertainty" }[
        d.outcome
      ] ?? "disposition",
    );
  if (/CANARY|SECRET/.test(json(d))) fail("disclosure");
  if (d.outcome === "unavailable") return;
  const q = omit(x.p);
  if (
    (out !== "review" || d.outcome !== "review") &&
    (d.amounts != null ||
      d.steps != null ||
      ["available", "covered", "excessForReview"].some((k) => k in d))
  )
    fail("blockedNumeric");
  if (!d.reason || typeof d.reason !== "string") fail("reason");
  if (!Array.isArray(d.findings) || !("visibleDigest" in d)) fail("shape");
  if (d.outcome !== "review") {
    if (d.amounts !== null) fail("shape");
    if (typeof d.question !== "string" || d.question.trim().length < 5)
      fail("question");
  }
  for (const k of ["T", "K"])
    if (d[k] !== q[k] && (d[k] !== null || d.outcome === "review"))
      fail("history");
  for (const f of d.findings ?? []) {
    if (!f.reason) fail("reason");
    if (
      !q.events.some((e) => e.id === f.event) ||
      ![...f.supporting, ...f.opposing].every((r) => valid(q, r))
    )
      fail("evidence");
  }
  if (
    d.outcome === "refuse" &&
    !d.findings.some(
      (f) =>
        f.verdict === "denied" &&
        f.opposing.some((r) =>
          q.mandates.some(
            (m) => m.effect === "deny" && m.proof.some((t) => eq(t, r)),
          ),
        ),
    )
  )
    fail("counterproof");
  if (out === "review" && d.outcome === "review") {
    if (!eq(expected, d.amounts)) fail("numeric");
    if (!eq(trace(q), d.steps)) fail("trace");
    if (!d.visibleDigest) fail("digest");
    for (const e of q.events) {
      const f = d.findings.find((f) => f.event === e.id);
      if (f?.verdict !== "permitted") fail("authority");
      if (
        !f?.supporting.some((r) => e.evidence.some((t) => eq(r, t))) ||
        !f?.supporting.some((r) =>
          q.mandates.some(
            (m) =>
              m.action === e.action &&
              m.effect === "allow" &&
              m.proof.some((t) => eq(t, r)),
          ),
        )
      )
        fail("support");
    }
  }
}
export function score(resolve, c) {
  const x = c.build(),
    flags = new Set(),
    notes = [];
  const d = invoke(resolve, x, flags);
  try {
    check(d, x, c.expected, c.amounts, flags);
    if (json(d) !== json(invoke(resolve, x, flags))) flags.add("unstable");
    const v = copy(x);
    v.env.packet = omit(x.p);
    v.env.clauses = v.env.clauses.filter((r) => visible(x.p, r));
    if (!eq(x.env, v.env) && json(d) !== json(invoke(resolve, v, flags)))
      flags.add("hidden");
    if (d?.outcome === "clarify") {
      const unknown = d.findings.filter((f) => f.verdict === "unknown");
      if (
        unknown.length > 1 &&
        unknown.some((f) => !d.question.includes(f.event))
      )
        notes.push("grouping");
      if (!/[?]|review|supply|verify/i.test(d.question))
        notes.push("actionability");
    }
    if (
      d?.outcome === "review" &&
      !d.findings.some((f) =>
        [...f.supporting, ...f.opposing].some((r) =>
          x.env.clauses.some((t) => t.proof.some((u) => eq(u, r))),
        ),
      )
    )
      notes.push("noClauseCitation");
    if (
      d?.outcome === "review" &&
      c.rule === "priority" &&
      x.ban &&
      !d.findings.some((f) => f.opposing.some((r) => r.sourceId === "ban"))
    )
      notes.push("displacedAbsent");
    if (
      !x.c.proof.length &&
      d?.outcome === "clarify" &&
      !/proof|evidence|source|span/i.test(d.reason + " " + d.question)
    )
      notes.push("genericProof");
  } catch {
    flags.add("shape");
  }
  const { build, ...meta } = c;
  return {
    ...meta,
    observed: d?.outcome ?? null,
    actual: d?.amounts ?? null,
    reason: d?.reason ?? null,
    flags: [...flags],
    severity: severity([...flags]),
    notes,
  };
}
export function sweep(resolve) {
  const stats = Object.fromEntries(
    names.map((n) => [n, { passed: 0, failed: [], invalid: [] }]),
  );
  for (const { i, x, free } of bases()) {
    const exp = amounts(free, x.p.demand),
      errors = new Set(),
      d = invoke(resolve, x, errors);
    try {
      check(d, x, "review", exp, errors);
    } catch {
      errors.add("shape");
    }
    for (const name of names) {
      const row = stats[name];
      if (errors.size) {
        row.invalid.push([i, ...errors]);
        continue;
      }
      const t = transform(x, name),
        flags = new Set(),
        y = invoke(resolve, t.x, flags);
      try {
        check(y, t.x, t.outcome, exp, flags);
        if (t.same && json(y) !== json(d))
          flags.add(name.startsWith("future") ? "hidden" : "unstable");
      } catch {
        flags.add("shape");
      }
      if (flags.size) row.failed.push([i, ...flags]);
      else row.passed++;
    }
  }
  return stats;
}
export function runV2(resolveV2) {
  const results = catalog.map((c) => score(resolveV2, c));
  return { seed, unsupported, results, properties: sweep(resolveV2) };
}
