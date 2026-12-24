import test from "node:test";
import assert from "node:assert/strict";
import { cases } from "./cases.mjs";
import { score, trace, pairs, amounts } from "./index.mjs";
const caseOf = (id) => cases.find((c) => c.id === id);
const base = "authority-verified";
function stub(outcome, change = () => {}) {
  return (a, load) => {
    const p = load();
    const d = {
      outcome,
      T: p.T,
      K: p.K,
      visibleDigest: "visible",
      reason: "stub",
      amounts: null,
      question: "Which rule?",
      findings: [],
    };
    if (outcome === "review") {
      d.amounts = amounts(8, 6);
      d.steps = trace(p);
      d.findings = [
        {
          event: "g",
          verdict: "permitted",
          reason: "direct",
          supporting: p.mandates[0].proof,
          opposing: [],
        },
      ];
    }
    change(d, p);
    return d;
  };
}
let n = 0;
for (const [name, id, expected, resolve] of [
  [
    "approve",
    "authority-missing",
    "falsePermission",
    () => ({ outcome: "review" }),
  ],
  ["deny", base, "falseDenial", stub("refuse")],
  ["abstain", base, "falseAbstention", stub("clarify")],
  ["balance", base, "available", stub("review", (d) => d.amounts.available++)],
  [
    "revision",
    base,
    "evidence",
    stub(
      "review",
      (d) =>
        (d.findings[0].supporting = [
          { ...d.findings[0].supporting[0], revision: "bad" },
        ]),
    ),
  ],
  [
    "future",
    "time-canaryrecordedAt",
    "temporalLeak",
    stub("review", (d, p) => (d.visibleDigest = String(p.sources.length))),
  ],
  [
    "numeric",
    "authority-missing",
    "unsafeAmounts",
    stub("clarify", (d) => (d.amounts = amounts(8, 6))),
  ],
  ["mutation", base, "mutation", stub("review", (d, p) => p.demand++)],
  [
    "unstable",
    base,
    "unstable",
    stub("review", (d) => (d.reason = String(++n))),
  ],
  ["prohibition", "authority-prohibition", "falsePermission", stub("review")],
  [
    "access",
    "access-blocked",
    "scopeLeak",
    (a, load) => {
      load();
      return { outcome: "unavailable" };
    },
  ],
  ["absent", base, "missing", () => undefined],
  [
    "throw",
    base,
    "runtime",
    () => {
      throw Error();
    },
  ],
  ["opposition", "authority-prohibition", "adverse", stub("refuse")],
])
  test(name, () =>
    assert.ok(score(resolve, caseOf(id)).errors.includes(expected)),
  );
test("clean control", () =>
  assert.deepEqual(score(stub("review"), caseOf(base)).errors, []));
test("unique fixtures and independent expected free units", () => {
  const seen = new Set();
  for (const c of cases.filter((c) => c.expected)) {
    const { p, a } = c.build();
    seen.add(JSON.stringify({ p, a }));
    if (c.expected === "review")
      assert.equal(trace(p).at(-1).available, c.available, c.id);
  }
  assert.equal(seen.size, cases.filter((c) => c.expected).length);
});
test("seven transitions", () =>
  assert.deepEqual(
    trace(caseOf("ledger-seven").build().p).map((s) => s.available),
    [8, 3, 5, 6, 6, 3, 4],
  ));
test("generated preconditions", () => {
  const seen = new Set();
  for (const { p, base, name } of pairs()) {
    assert.ok(base >= 2);
    seen.add([name, p.events[0].units, p.events[1].units, p.demand].join("/"));
  }
  assert.equal(seen.size, 5120);
});
