import test from "node:test";
import assert from "node:assert/strict";
import { score } from "./index.mjs";
import { catalog } from "./catalog.mjs";
import { bases, names, transform } from "./properties.mjs";
import { trace, amounts } from "../../reference-evaluation/index.mjs";
import { omit, copy } from "./fixtures.mjs";
const find = (id) => catalog.find((c) => c.id === id);
function stub(out, edit = () => {}) {
  return (a, load) => {
    const { packet: p, clauses } = load();
    const d = {
      outcome: out,
      amounts: null,
      T: p.T,
      K: p.K,
      reason: "stub",
      question: "Which proof?",
      visibleDigest: "d",
      findings: [],
    };
    if (out === "review") {
      d.steps = trace(p);
      d.amounts = amounts(d.steps.at(-1).available, p.demand);
      d.findings = omit(p).events.map((e) => ({
        event: e.id,
        verdict: "permitted",
        reason: "direct",
        supporting: copy([...e.evidence, ...(p.mandates[0]?.proof ?? [])]),
        opposing: [],
      }));
    }
    edit(d, p, clauses);
    return d;
  };
}
const ok = "cap-valid",
  approve = stub("review"),
  block = stub("clarify");
let n = 0;
const mutants = [
  ["always approve", "cap-missing-root", "permission", approve],
  ["always refuse", ok, "denial", stub("refuse")],
  ["always clarify", ok, "uncertainty", block],
  ["gross accumulation", "cap-pair-over", "permission", approve],
  ["ignore threshold", "approval-above-missing", "permission", approve],
  ["strict equality", "approval-equal-missing", "permission", approve],
  ["ignore survival", "survival-valid", "uncertainty", block],
  ["overbroad survival", "survival-at-issue", "permission", approve],
  ["wrong revision", "continuity-wrong-revision", "permission", approve],
  ["ignore priority", "priority-valid", "uncertainty", block],
  ["counterproof", "cap-controlling", "counterproof", stub("refuse")],
  [
    "access",
    "access-cap-denied",
    "loadDenied",
    (a, l) => {
      l();
      return { outcome: "unavailable" };
    },
  ],
  [
    "leak",
    "time-cap-hidden-clause",
    "hidden",
    stub("review", (d, p, c) => (d.visibleDigest = String(c.length))),
  ],
  [
    "numeric blocked",
    "cap-over-one",
    "blockedNumeric",
    stub("clarify", (d) => (d.amounts = amounts(4, 6))),
  ],
  ["unsupported", "access-cap-version", "permission", approve],
  ["scope order", "access-cap-scope-first", "disclosure", block],
  [
    "runtime",
    ok,
    "runtime",
    () => {
      throw Error();
    },
  ],
  ["missing", ok, "missing", () => undefined],
  [
    "question",
    "cap-over-one",
    "question",
    stub("clarify", (d) => (d.question = "")),
  ],
  ...Object.entries({
    revision: [
      "evidence",
      (d) => (d.findings[0].supporting[0].revision = "bad"),
    ],
    offset: ["evidence", (d) => d.findings[0].supporting[0].startByte++],
    source: [
      "evidence",
      (d) => (d.findings[0].supporting[0].sourceId = "missing"),
    ],
    provenance: ["support", (d) => (d.findings[0].supporting = [])],
    unstable: ["unstable", (d) => (d.visibleDigest = String(n++))],
    mutation: ["mutation", (d, p) => p.demand++],
    accounting: ["numeric", (d) => d.amounts.available++],
    excess: ["numeric", (d) => d.amounts.excessForReview++],
    trace: ["trace", (d) => d.steps[0].held++],
    wrongTime: ["history", (d) => (d.K = null)],
    diagnostic: ["disclosure", (d) => (d.reason = "CANARY")],
    reason: ["reason", (d) => (d.reason = "")],
    digest: ["digest", (d) => (d.visibleDigest = null)],
    verdict: ["authority", (d) => (d.findings[0].verdict = "unknown")],
  }).map(([name, [flag, edit]]) => [name, ok, flag, stub("review", edit)]),
];
for (const [name, id, flag, fn] of mutants)
  test(name, () => assert.ok(score(fn, find(id)).flags.includes(flag)));
test("clean", () => assert.deepEqual(score(approve, find(ok)).flags, []));
test("unique catalog", () =>
  assert.equal(new Set(catalog.map((c) => c.id)).size, catalog.length));
test("generated bases", () => {
  const unique = new Set();
  for (const { x, free } of bases()) {
    assert.equal(trace(x.p).at(-1).available, free);
    assert.equal(x.e.units, x.c.maximum);
    assert.equal(x.e.units, x.env.clauses[1].threshold);
    unique.add([x.e.units, free, x.p.demand].join());
  }
  assert.equal(unique.size * names.length, 20000);
});
