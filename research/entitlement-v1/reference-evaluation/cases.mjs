import {
  packet,
  access,
  scope,
  act,
  source,
  ref,
  copy,
  day,
  clocks,
  delegate,
  withdraw,
  opposition,
  seven,
  mandate,
} from "./fixtures.mjs";
export const cases = [];
const C = "clarify",
  D = "refuse",
  U = "unavailable",
  X = "exploratory";
let family;
function add(name, expected, edit = () => {}, kind = "normative") {
  const build = () => {
    const p = packet(),
      a = access();
    edit(p, p.mandates[0], p.events[0], a);
    return { p, a };
  };
  cases.push({
    id: family + "-" + name,
    family,
    kind,
    build,
    expected: typeof expected === "number" ? "review" : expected,
    available: typeof expected === "number" ? expected : null,
  });
}
family = "authority";
add("verified", 8);
add("missing", C, (p) => (p.mandates = []));
add("unsigned", C, (p, m, e) => (e.verified = false));
for (const [name, fields] of Object.entries({
  disputed: { verified: false },
  actor: { actor: "A" },
  action: { action: "reserve" },
  target: { target: "h" },
  expired: { untilExclusive: "2026-03-01T08:59:59.999Z" },
  exclusive: { untilExclusive: day(1) },
  early: { effectiveAt: day(2) },
  excess: { maxPerAct: 7 },
  issuer: { issuer: "A" },
  orphan: { parent: "lost" },
  cosign: { coSigners: ["S"] },
  missingProof: { proof: [] },
}))
  add(name, C, (p, m) => Object.assign(m, fields));
for (const k of ["project", "service", "revision"])
  add(k, C, (p, m) => (m.scope[k] = "other"));
add("inclusive", 8, (p, m) => (m.effectiveAt = day(1)));
add("below", 8, (p, m) => (m.maxPerAct = 9));
add("exact", 8, (p, m) =>
  Object.assign(m, {
    maxPerAct: 8,
    effectiveAt: day(1),
    untilExclusive: day(2),
  }),
);
add("signed", 8, (p, m, e) => {
  m.coSigners = ["S"];
  e.coSigners = ["S"];
});
add("alternative", 8, (p, m) => {
  m.maxPerAct = 1;
  mandate(p, "grant", { id: "other" });
});
add("noPool", C, (p, m) => {
  m.maxPerAct = 4;
  mandate(p, "grant", { id: "other", maxPerAct: 4 });
});
for (const [name, expected, change] of [
  ["valid", 8, () => {}],
  ["wrongIssuer", C, (r, c) => (c.issuer = "A")],
  ["missingParent", C, (r, c) => (c.parent = "absent")],
  ["forbidden", C, (r) => (r.mayDelegate = false)],
  ["expandedAction", C, (r) => (r.action = "release")],
  ["longer", C, (r) => (r.untilExclusive = day(3))],
  ["larger", C, (r, c) => (c.maxPerAct = 9)],
  ["premature", C, (r) => (r.effectiveAt = day(1))],
  [
    "cycle",
    C,
    (r, c) => {
      r.parent = c.id;
      r.issuer = c.actor;
      c.mayDelegate = true;
    },
  ],
  [
    "selfCycle",
    C,
    (r, c) => {
      c.parent = c.id;
      c.issuer = c.actor;
      c.mayDelegate = true;
    },
  ],
  [
    "multi",
    8,
    (r, c, p, e) => {
      delegate(p, c, "V");
      e.actor = "V";
    },
  ],
  ["ancestorLost", C, (r, c, p) => withdraw(p)],
  ["unsignedParent", C, (r) => (r.verified = false)],
  ["lostCosigner", C, (r) => (r.coSigners = ["S"])],
  ["narrower", 8, (r) => (r.maxPerAct = 10)],
  ["shiftedTarget", C, (r) => (r.target = "h")],
])
  add("chain-" + name, expected, (p, r, e) => {
    e.actor = "U";
    change(r, delegate(p, r, "U"), p, e);
  });
add("prohibition", D, (p) => opposition(p));
add("conflict", C, (p) => opposition(p, false));
for (const [name, expected, fields] of [
  ["at", C, {}],
  ["before", C, { effectiveAt: scope.start }],
  ["later", 8, { effectiveAt: day(2) }],
  ["missingNotice", C, { notice: "required" }],
  ["receiptAt", C, { notice: "required", receivedAt: day(1) }],
  ["receiptAfter", 8, { notice: "required", receivedAt: day(3) }],
  ["unknown", C, { verified: false }],
  ["late", 8, { recordedAt: day(21) }],
  ["known", C, { recordedAt: day(19) }],
])
  add("withdraw-" + name, expected, (p) => withdraw(p, fields));
family = "time";
for (const axis of ["T", "K"])
  for (const [label, n] of [
    ["before", 1],
    ["equal", 2],
    ["after", 3],
  ]) {
    add(axis + label, n === 1 ? 8 : 6, (p) => {
      act(p, "d", "consume", 2);
      clocks(p, axis === "T" ? day(n) : p.T, axis === "K" ? day(n) : p.K);
    });
  }
for (const action of ["release", "amend"])
  for (const k of [9, 10]) {
    add(
      action + k,
      (action === "release" ? 5 : 8) + (k === 10 ? 2 : 0),
      (p) => {
        if (action === "release") act(p, "h", "reserve", 3);
        act(
          p,
          "late",
          action,
          2,
          action === "release" ? "h" : null,
        ).recordedAt = day(10);
        clocks(p, p.T, day(k));
      },
    );
  }
for (const k of [9, 10])
  add("withdraw" + k, k === 9 ? 8 : C, (p) => {
    withdraw(p, { recordedAt: day(10) });
    clocks(p, p.T, day(k));
  });
for (const [name, t] of Object.entries({
  offset: "2026-03-10T09:00:00.000+00:00",
  precision: "2026-03-10T09:00:00Z",
  date: "2026-02-30T09:00:00.000Z",
  micro: "2026-03-10T09:00:00.000001Z",
}))
  add(name, C, (p) => clocks(p, t, p.K));
add("start", 8, (p, m, e) => (e.effectiveAt = scope.start));
add("end", C, (p, m, e) => {
  clocks(p, scope.endExclusive, scope.endExclusive);
  e.effectiveAt = p.T;
});
for (const key of ["T", "K", "recordedAt"])
  add("review" + key, C, (p) => (p.review[key] = day(21)));
for (const key of ["effectiveAt", "recordedAt"]) {
  add(
    "hiddenSource" + key,
    C,
    (p) => (p.sources.find((s) => s.id === "g")[key] = day(21)),
  );
  add("canary" + key, 8, (p) => {
    source(p, "SECRET", "CANARY");
    p.sources.at(-1)[key] = day(21);
  });
}
add("missingReview", C, (p) => delete p.review);
family = "ledger";
const H = ["h", "reserve", 5],
  L = ["l", "release", 2, "h"],
  V = ["v", "convert", 3, "h"],
  B = ["d", "consume", 3],
  R = ["r", "reverse", 1, "d"];
for (const [name, out, ...rows] of [
  ["add", 11, ["f", "grant", 3]],
  ["reserve", 3, H],
  ["consume", 5, B],
  ["release", 5, H, L],
  ["convert", 3, H, V],
  ["reverse", 6, B, R],
  ["increase", 10, ["i", "amend", 2]],
  ["decrease", 6, ["i", "amend", -2]],
  ["empty", 0, ["i", "amend", -8]],
  ["partials", 7, H, L, ["l2", "release", 2, "h"]],
  ["reversals", 8, B, R, ["r2", "reverse", 2, "d"]],
  ["overRelease", C, H, L, ["l2", "release", 4, "h"]],
  ["overConvert", C, H, V, ["v2", "convert", 3, "h"]],
  ["overReverse", C, B, R, ["r2", "reverse", 3, "d"]],
  ["absent", C, L],
  ["self", C, ["v", "convert", 1, "v"]],
  ["wrong", C, H, ["r", "reverse", 1, "h"]],
  ["inverseConversion", C, H, V, ["r", "reverse", 1, "v"]],
  ["negative", C, ["n", "consume", -1]],
  ["zero", C, ["n", "amend", 0]],
  ["exhaust", 0, H, B],
  ["heldDeficit", C, H, ["i", "amend", -4]],
  ["spentDeficit", C, B, ["i", "amend", -6]],
  ["transient", C, H, ["d", "consume", 4], L],
  ["consumeHold", 5, H, V, L],
  ["twoHolds", 2, H, ["j", "reserve", 3], L],
  ["wrongBucket", C, H, ["j", "reserve", 2], ["k", "release", 3, "j"]],
  ["directFull", 8, B, ["r", "reverse", 3, "d"]],
  ["absolute", C, ["n", "amend", -9]],
])
  add(name, out, (p) => rows.forEach((row) => act(p, ...row)));
add("unsafe", C, (p, m, e) => (e.units = m.maxPerAct = 2 ** 53));
add("overflow", C, (p, m, e) => {
  e.units = m.maxPerAct = Number.MAX_SAFE_INTEGER;
  act(p, "a", "grant", 1);
});
add("moreDemand", 8, (p) => (p.demand = 10));
add("seven", 4, seven, "anchor");
add(
  "retry",
  4,
  (p) => {
    seven(p);
    p.events.push(copy(p.events[3]));
  },
  "anchor",
);
add(
  "withheld",
  C,
  (p) => {
    seven(p);
    for (const r of [...p.sources, ...p.mandates])
      if (r.id === "m-release") r.recordedAt = day(21);
  },
  "anchor",
);
family = "evidence";
for (const [label, text] of Object.entries({
  hindi: "नमस्ते",
  accent: "é",
  emoji: "🌿",
  combining: "é",
  space: "  \t ",
  multi: "a\nb",
  mixed: "a\r\nb\rc\n",
  bom: "\ufeffx",
})) {
  add(label, 8, (p, m, e) => {
    source(p, "u", "©" + text + "!");
    e.evidence = [ref("u", text, "©")];
  });
}
for (const [label, fields] of Object.entries({
  negative: { startByte: -1 },
  empty: { endByte: 0 },
  long: { endByte: 100 },
  fraction: { startByte: 0.5 },
  revision: { revision: "r2" },
  missing: { sourceId: "absent" },
  quote: { quote: "grant 7" },
  backward: { startByte: 4, endByte: 2 },
}))
  add(label, C, (p, m, e) => Object.assign(e.evidence[0], fields));
for (const [name, text, quote, startByte, endByte] of [
  ["left", "é", "�", 1, 2],
  ["right", "🌿", "�", 0, 3],
  ["normalize", "é", "é", 0, 3],
  ["trim", " a ", "a", 0, 3],
  ["newline", "a\r\nb", "a\nb", 0, 4],
])
  add(name, C, (p, m, e) => {
    source(p, "u", text);
    e.evidence = [{ ...ref("u", quote), startByte, endByte }];
  });
add("digest", C, (p) => (p.sources[3].sha256 = "0".repeat(64)));
add("duplicate", C, (p) => source(p, "g", "different"));
add("repeated", 8, (p, m, e) => e.evidence.push(copy(e.evidence[0])), X);
add("substitution", C, (p) => (p.sources[3].text += " CANARY"));
add("noEvidence", C, (p, m, e) => (e.evidence = []));
add("badMandate", C, (p, m) => (m.proof[0].revision = "r9"));
add("badRule", C, (p) => (p.review.rule.quote = "CANARY"));
family = "access";
add("blocked", U, (p, m, e, a) => (a.allowed = false));
for (const k of Object.keys(scope))
  add(
    k,
    U,
    (p, m, e, a) =>
      (a.scope[k] =
        k === "start" ? day(2) : k === "endExclusive" ? day(29) : "USD"),
  );
for (const [name, which] of [
  ["source", (p) => p.sources[3]],
  ["event", (p) => p.events[0]],
  ["power", (p) => p.mandates[0]],
  [
    "notice",
    (p) => {
      withdraw(p);
      return p.withdrawals[0];
    },
  ],
])
  add(name, C, (p) => (which(p).scope.tenant = "SECRET"), X);
add("blockedMalformed", U, (p, m, e, a) => {
  a.allowed = false;
  delete p.review;
});
family = "conflict";
add("incomplete", C, (p) => (p.review.complete = false));
add("inventory", C, (p) => delete p.review.inventory);
add("precedence", C, (p) => delete p.review.precedence);
add("unverifiedBan", C, (p) => (opposition(p).verified = false));
add("invalidBan", C, (p) => (opposition(p).proof = []));
add("limitedBan", 8, (p) => (opposition(p).maxPerAct = 7), X);
add("expiredBan", 8, (p) => (opposition(p).untilExclusive = day(1)));
add("otherActor", 8, (p) => (opposition(p).actor = "S"));
add("otherAction", 8, (p) => (opposition(p).action = "consume"));
add("futureBan", 8, (p) => (opposition(p).effectiveAt = day(21)));
add("lateBan", 8, (p) => (opposition(p).recordedAt = day(21)));
add("denialOnly", D, (p) => {
  p.mandates = [];
  opposition(p);
});
add("mixed", D, (p) => {
  act(p, ...B).verified = false;
  opposition(p);
});
add(
  "disputedReview",
  C,
  (p) => {
    p.review.complete = false;
    opposition(p);
  },
  X,
);
add(
  "withdrawBan",
  8,
  (p) => {
    opposition(p);
    withdraw(p, { mandate: "ban" });
  },
  X,
);
add("noPowerConsume", C, (p) => {
  act(p, ...B);
  p.mandates.pop();
});
add("noPowerAmend", C, (p) => {
  act(p, "a", "amend", 3);
  p.mandates.pop();
});
family = "identity";
add("retry", 8, (p, m, e) => p.events.push(copy(e)));
for (const [field, value] of Object.entries({
  key: "new",
  id: "new",
  units: 4,
  actor: "S",
  sequence: 9,
  recordedAt: day(2),
}))
  add("collision" + field, C, (p, m, e) =>
    p.events.push({ ...copy(e), [field]: value }),
  );
add("negativeSeq", C, (p, m, e) => (e.sequence = -1));
add("fractionalSeq", C, (p, m, e) => (e.sequence = 0.2));
add("unsafeSeq", C, (p, m, e) => (e.sequence = 2 ** 53));
add("tie", C, (p) => (act(p, ...B, null, day(1)).sequence = 0));
add("ordered", 5, (p) => act(p, ...B, null, day(1)));
add("backwards", C, (p) => {
  act(p, ...B, null, day(1)).sequence = 0;
  p.events[0].sequence = 1;
});
add("permuted", 5, (p) => {
  act(p, ...B);
  p.events.reverse();
});
add("duplicateMandate", C, (p) => p.mandates.push(copy(p.mandates[0])));
add("policy", C, (p) => (p.policy = "other"));
add("version", C, (p) => (p.version = 2));
add("extra", C, (p) => (p.secret = "CANARY"));
for (const name of [
  "aggregateLimit",
  "currencyConversion",
  "revisionContinuity",
])
  add(name, null, null, "unsupported");
