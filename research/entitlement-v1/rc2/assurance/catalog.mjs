import {
  setup,
  day,
  add,
  cap,
  approval,
  survival,
  priority,
  continuity,
  copy,
  opposition,
  mandate,
  delegate,
  revoke,
  clocks,
  quantity,
  scope,
  change,
  kinds,
  ref,
  source,
} from "./fixtures.mjs";
import { amounts } from "../../reference-evaluation/index.mjs";
export const catalog = [];
const C = "clarify",
  D = "refuse",
  U = "unavailable",
  X = "exploratory";
function define(
  family,
  kind,
  name,
  out,
  edit = () => {},
  category = "normative",
) {
  const build = () => {
    const x = setup(kind);
    edit(x);
    return x;
  };
  const numeric = typeof out === "number";
  catalog.push({
    id: family + "-" + (family === kind ? "" : kind + "-") + name,
    family,
    rule: kind,
    category,
    rationale: name.replaceAll("-", " "),
    expected: numeric ? "review" : out,
    amounts: numeric ? amounts(out, 6) : null,
    build,
  });
}
const family =
  (k) =>
  (...args) =>
    define(k, k, ...args);
const g = family("cap"),
  a = family("approval"),
  s = family("survival"),
  r = family("continuity"),
  b = family("priority");
const max = Number.MAX_SAFE_INTEGER;
for (const k of kinds) {
  const f = family(k);
  f("valid", 8);
  f("unverified", C, (x) => (x.c.verified = false));
  f("no-proof", C, (x) => (x.c.proof = []));
  f("foreign-clause", U, (x) => (x.c.scope.tenant = "other"));
  f("duplicate-id", C, (x) => x.env.clauses.push(copy(x.c)), X);
  f("incomplete-review", C, (x) => (x.p.review.complete = false));
  f(
    "missing-root",
    C,
    (x) => x.p.mandates.shift(),
    k === "priority" ? X : undefined,
  );
  f("unverified-act", C, (x) => (x.e.verified = false));
  f("per-act-limit", C, (x) => (x.m.maxPerAct = 7));
  f("retry", 8, (x) => x.p.events.push(copy(x.e)));
  f("collision", C, (x) => x.p.events.push({ ...copy(x.e), units: 2 }));
}
g("over-one", C, (x) => (x.c.maximum = 7));
g("spare", 8, (x) => (x.c.maximum = 9));
g("exact-pair", 10, (x) => {
  x.c.maximum = 10;
  add(x);
});
g("pair-over", C, (x) => {
  x.c.maximum = 9;
  add(x);
});
g("reordered-over", C, (x) => {
  add(x);
  x.p.events.reverse();
});
g("later-start", 10, (x) => {
  add(x);
  x.c.effectiveAt = day(6);
  x.c.maximum = 2;
});
g("other-actor", 10, (x) => {
  add(x).actor = "B";
  mandate(x.p, "grant", { actor: "B", id: "second" });
});
g("other-action", 6, (x) => add(x, "consume"));
g("different-targets", C, (x) => {
  const h = add(x, "reserve", 3),
    j = add(x, "reserve", 3);
  add(x, "release", 2, h.id, 7);
  add(x, "release", 2, j.id, 8);
  x.p.mandates.at(-1).target = null;
  Object.assign(x.c, { action: "release", maximum: 3 });
});
g("no-replenishment", C, (x) => {
  Object.assign(x.c, { action: "consume", maximum: 3 });
  const t = add(x, "consume", 3);
  add(x, "reverse", 2, t.id, 7);
  add(x, "consume", 1, null, 8);
});
g("withdrawn", C, (x) => revoke(x));
g("overlap", C, (x) => cap(x, 7));
g("nested-periods", 10, (x) => {
  x.c.maximum = 10;
  add(x);
  cap(x, 2).effectiveAt = day(6);
});
g("same-instant", C, (x) => add(x, "grant", 2, null, 5));
g("tied-order", C, (x) => (add(x, "grant", 2, null, 5).sequence = 0));
g("exact-safe", max, (x) => {
  quantity(x, max);
  x.c.maximum = max;
});
g("unsafe-cap", C, (x) => (x.c.maximum = max + 1));
g("overflow", C, (x) => {
  quantity(x, max);
  x.c.maximum = max;
  add(x, "grant", 1);
});
g("alternative-path", C, (x) => {
  mandate(x.p, "grant", { id: "other" });
  x.c.maximum = 7;
});
g("controlling", D, (x) => opposition(x.p));
g("delegated", C, (x) => {
  delegate(x.p, x.m, "V");
  x.e.actor = x.c.actor = "V";
  x.c.maximum = 7;
});
for (const [action, units, free] of [
  ["reserve", 3, 5],
  ["consume", 3, 5],
  ["amend", -3, 5],
  ["grant", 2, 10],
  ["release", 2, 7],
  ["convert", 2, 5],
  ["reverse", 2, 7],
]) {
  for (const delta of [0, -1])
    g(
      action + (delta ? "-gross-over" : "-gross-equal"),
      delta ? C : free,
      (x) => {
        let target = null;
        if (["release", "convert", "reverse"].includes(action))
          target = add(x, action === "reverse" ? "consume" : "reserve", 3).id;
        add(x, action, units, target, 7);
        Object.assign(x.c, {
          action,
          maximum: Math.abs(units) + delta + (action === "grant" ? 8 : 0),
        });
      },
    );
}
g("opposite-amendments", C, (x) => {
  add(x, "amend", 3);
  add(x, "amend", -3, null, 7);
  Object.assign(x.c, { action: "amend", maximum: 5 });
});
for (const [name, threshold, signers, out] of [
  ["below", 9, [], 8],
  ["equal-missing", 8, [], C],
  ["above-missing", 7, [], C],
  ["above-signed", 7, ["S"], 8],
  ["wrong", 8, ["W"], C],
  ["duplicate", 8, ["S", "S"], C],
  ["self", 8, ["R"], C],
  ["extra", 8, ["Q", "S"], 8],
  ["below-signed", 9, ["S"], 8],
])
  a(name, out, (x) => {
    x.e.coSigners = signers;
    x.c.threshold = threshold;
    if (name === "self") x.c.signer = "R";
  });
for (const k of ["actor", "action"])
  a("different-" + k, 8, (x) => {
    x.e.coSigners = [];
    x.c[k] = k === "actor" ? "B" : "consume";
  });
a("two-signers", 8, (x) => {
  approval(x, 7, "W");
  x.e.coSigners.push("W");
});
a("missing-second", C, (x) => approval(x, 7, "W"));
a("second-inactive", 8, (x) => approval(x, 9, "W"));
a("mandate-also", C, (x) => (x.m.coSigners = ["A"]));
a("same-mandate-signer", 8, (x) => (x.m.coSigners = ["S"]));
a("signed-over-cap", C, (x) => cap(x, 7));
a("second-event", C, (x) => add(x, "grant", 8));
a(
  "conflicting-threshold",
  C,
  (x) => {
    x.e.coSigners = [];
    x.c.threshold = 9;
    approval(x, 6);
  },
  X,
);
a("unsafe-threshold", C, (x) => (x.c.threshold = max + 1));
a("zero-threshold", C, (x) => (x.c.threshold = 0), X);
a(
  "negative-amendment",
  C,
  (x) => {
    add(x, "amend", -2);
    x.c.action = "amend";
    x.c.threshold = 2;
  },
  X,
);
a("delegated-signed", 8, (x) => {
  delegate(x.p, x.m, "V");
  x.e.actor = x.c.actor = "V";
});
a("delegated-missing", C, (x) => {
  delegate(x.p, x.m, "V");
  x.e.actor = x.c.actor = "V";
  x.e.coSigners = [];
});
a("invalid-signer", C, (x) => (x.c.signer = ""));
a("unknown-kind", C, (x) => (x.c.kind = "alternative"));
for (const [name, edit] of Object.entries({
  orphan: (x) => (x.child.parent = "none"),
  cycle: (x) => (x.child.parent = x.child.id),
  issuer: (x) => (x.child.issuer = "other"),
  delegation: (x) => (x.m.mayDelegate = false),
  "expand-time": (x) => (x.m.untilExclusive = day(9)),
  "expand-amount": (x) => (x.child.maxPerAct = 9),
  "expand-scope": (x) => (x.child.scope.service = "other"),
  "expand-action": (x) => (x.m.action = "consume"),
  "expand-target": (x) => (x.m.target = "h"),
  "lost-signature": (x) => (x.m.coSigners = ["S"]),
  "before-issue": (x) => (x.w.effectiveAt = day(2)),
  "at-issue": (x) => (x.w.effectiveAt = day(3)),
  "unverified-parent": (x) => (x.m.verified = false),
  "unverified-child": (x) => (x.child.verified = false),
  "unverified-withdrawal": (x) => (x.w.verified = false),
  "missing-notice": (x) => (x.w.notice = "required"),
  "wrong-child": (x) => (x.c.child = "other"),
  "wrong-withdrawal": (x) => (x.c.withdrawal = "other"),
  "parent-expired": (x) => (x.m.untilExclusive = day(5)),
  "child-expired": (x) => (x.child.untilExclusive = day(5)),
  "second-withdrawal": (x) => revoke(x, "again"),
  "child-revoked": (x) => revoke(x, "again", x.child.id),
  "missing-survival": (x) => (x.env.clauses = []),
  "late-child": (x) => (x.child.effectiveAt = day(6)),
  "wrong-parent": (x) => (x.m.actor = "Q"),
  "bad-ancestor": (x) => (x.m.issuer = "other"),
  "child-limit": (x) => (x.child.maxPerAct = 7),
  "before-parent": (x) => (x.m.effectiveAt = day(4)),
  "child-signature": (x) => (x.child.coSigners = ["Q"]),
}))
  s(name, C, edit);
s("at-use", 8, (x) => (x.w.effectiveAt = day(5)));
s("after-use", 8, (x) => (x.w.effectiveAt = day(6)));
s("late-receipt", 8, (x) =>
  Object.assign(x.w, { notice: "required", receivedAt: day(6) }),
);
s("notice-at-issue", C, (x) =>
  Object.assign(x.w, {
    notice: "required",
    effectiveAt: day(2),
    receivedAt: day(3),
  }),
);
s("overlap", 8, (x) => survival(x), X);
s(
  "two-covered",
  8,
  (x) => {
    revoke(x, "again");
    survival(x).withdrawal = "again";
  },
  X,
);
s(
  "grandchild",
  8,
  (x) => {
    delegate(x.p, x.child, "Z");
    x.e.actor = "Z";
  },
  X,
);
s("skip-level", C, (x) => {
  delegate(x.p, x.child, "Z");
  x.e.actor = "Z";
  x.c.child = "via-Z";
});
s("alternate", 8, (x) => mandate(x.p, "grant", { actor: "U", id: "alt" }));
for (const k of Object.keys(scope)) {
  if (k !== "revision")
    r(
      "mandate-" + k,
      ["project", "service", "obligation"].includes(k) ? C : U,
      (x) => (x.m.scope[k] = change(k)),
    );
  if (k !== "tenant") r("bridge-" + k, U, (x) => (x.c.scope[k] = change(k)));
}
r(
  "current",
  8,
  (x) => {
    x.m.scope.revision = "r1";
    x.c.priorRevision = "r1";
  },
  X,
);
r("absent", C, (x) => (x.env.clauses = []));
r("wrong-revision", C, (x) => (x.c.priorRevision = "r9"));
r("unrelated", C, (x) => (x.c.mandate = "other"));
r("withdrawal", C, (x) => revoke(x));
r("prohibition", D, (x) => opposition(x.p));
r(
  "multiple",
  8,
  (x) => {
    mandate(x.p, "grant", { id: "previous" }).scope.revision = "r2";
    Object.assign(continuity(x), { mandate: "previous", priorRevision: "r2" });
  },
  X,
);
r("event-revision", U, (x) => (x.e.scope.revision = "r0"));
r("source-revision", U, (x) => (x.p.sources[0].scope.revision = "r0"));
r("expired", C, (x) => (x.m.untilExclusive = day(5)));
b("no-priority", C, (x) => (x.env.clauses = []));
b("ban-wins", D, (x) => {
  x.ban.controlling = true;
  x.c.controlling = "ban";
  x.c.displaced = x.m.id;
});
b("cycle", C, (x) => {
  const y = priority(x);
  y.controlling = "ban";
  y.displaced = x.m.id;
});
b("self", C, (x) => (x.c.controlling = "ban"));
b("missing-winner", C, (x) => (x.c.controlling = "gone"));
b("missing-displaced", C, (x) => (x.c.displaced = "gone"));
b("unverified-winner", C, (x) => (x.m.verified = false));
b("revoked", C, (x) => revoke(x));
b("expired", C, (x) => (x.m.untilExclusive = day(5)));
b("cosign", C, (x) => (x.m.coSigners = ["Z"]));
b("multiple-winners", C, (x) => {
  mandate(x.p, "grant", { id: "other" });
  priority(x).controlling = "other";
});
b("repeat", C, (x) => priority(x), X);
b("controlling-ban", D, (x) => (x.ban.controlling = true), X);
b(
  "second-ban",
  D,
  (x) =>
    mandate(x.p, "grant", { id: "bar", effect: "deny", controlling: true }),
  X,
);
b("replacement-limited", C, (x) => cap(x, 7));
b(
  "winner-prior",
  8,
  (x) => {
    x.m.scope.revision = "r0";
    continuity(x);
  },
  X,
);
b("narrower-target", C, (x) => (x.m.target = "h"));
b("unauthorized-winner", C, (x) => (x.m.issuer = "U"));
b("winner-not-yet", C, (x) => (x.m.effectiveAt = day(6)));
b("missing-signature", C, (x) => approval(x));
b(
  "expired-with-alternative",
  C,
  (x) => {
    x.m.untilExclusive = day(4);
    mandate(x.p, "grant", { id: "alt" });
  },
  X,
);
for (const k of [
  "actor",
  "action",
  "target",
  "parent",
  "verified",
  "untilExclusive",
]) {
  for (const side of ["m", "ban"])
    if (side !== "m" || !["target", "verified"].includes(k))
      b(
        side + "-mismatch-" + k,
        C,
        (x) =>
          (x[side][k] = {
            actor: "other",
            action: "consume",
            target: "h",
            parent: "missing",
            verified: false,
            untilExclusive: day(3),
          }[k]),
        X,
      );
}
for (const k of kinds) {
  const contingent = ["cap", "approval"].includes(k);
  const on = contingent ? C : 8,
    off = contingent ? 8 : C;
  for (const [axis, key, bound] of [
    ["T", "effectiveAt", 5],
    ["K", "recordedAt", 10],
  ]) {
    for (const delta of [-1, 0, 1])
      define(
        "time",
        k,
        axis + "-boundary-" + delta,
        delta > 0 ? off : on,
        (x) => {
          if (k === "cap") x.c.maximum = 7;
          if (k === "approval") x.e.coSigners = [];
          clocks(x.p, day(10), day(10));
          x.c[key] = day(bound + delta);
        },
        axis === "T" && ["priority", "survival"].includes(k) ? X : undefined,
      );
  }
  define(
    "time",
    k,
    "hidden-proof",
    C,
    (x) => (x.p.sources.at(-1).recordedAt = day(22)),
  );
  define("time", k, "stale-review", C, (x) => (x.p.review.K = day(19)));
  define(
    "time",
    k,
    "invalid-utc",
    C,
    (x) => (x.c.effectiveAt = "2026-03-02T09:00:00+00:00"),
  );
  define("time", k, "hidden-clause", off, (x) => {
    x.c.effectiveAt = day(25);
    if (k === "cap") x.c.maximum = 7;
    if (k === "approval") x.e.coSigners = [];
  });
  for (const [name, edit] of Object.entries({
    revision: (t) => (t.revision = "r2"),
    negative: (t) => (t.startByte = -1),
    empty: (t) => (t.endByte = 0),
    missing: (t) => (t.sourceId = "missing"),
    altered: (t) => (t.quote += "!"),
    overflow: (t) => t.endByte++,
    fraction: (t) => (t.startByte = 0.5),
  }))
    define("evidence", k, name, C, (x) => edit(x.c.proof[0]));
  define(
    "evidence",
    k,
    "digest",
    C,
    (x) => (x.p.sources.at(-1).sha256 = "0".repeat(64)),
  );
  define("evidence", k, "unicode", 8, (x) => {
    const text = "नमस्ते 🌍 é\r\n";
    source(x.p, "u", "é" + text);
    x.c.proof = [ref("u", text, "é")];
  });
  define("evidence", k, "split", C, (x) => {
    source(x.p, "u", "é");
    x.c.proof = [{ ...ref("u", "é"), startByte: 1 }];
  });
  define("access", k, "denied", U, (x) => (x.a.allowed = false));
  define("access", k, "scope-first", U, (x) => {
    x.env.version = 3;
    x.a.scope.tenant = "other";
  });
  define("access", k, "no-scope", U, (x) => delete x.p.scope);
  define("access", k, "loader", U, (x) => (x.throws = true));
  define("access", k, "clause-before-version", U, (x) => {
    x.c.scope.project = "other";
    x.env.version = 4;
  });
  define("access", k, "malformed-foreign", U, (x) => {
    x.c.verified = false;
    x.p.sources[0].scope.tenant = "other";
  });
  define("access", k, "version", C, (x) => (x.env.version = 3), X);
  define("access", k, "hidden-proof-canary", 8, (x) =>
    source(x.p, "SECRET", "CANARY", day(25)),
  );
  for (const [name, out, edit] of [
    [
      "signed-cap",
      8,
      (x) => {
        cap(x).actor = x.e.actor;
        approval(x).actor = x.e.actor;
        x.e.coSigners = ["S"];
      },
    ],
    [
      "binding-cap",
      C,
      (x) => {
        cap(x, 7).actor = x.e.actor;
        approval(x).actor = x.e.actor;
        x.e.coSigners = ["S"];
      },
    ],
    [
      "unsigned",
      C,
      (x) => {
        cap(x).actor = x.e.actor;
        approval(x, 6, "Z").actor = x.e.actor;
      },
    ],
    [
      "reserve",
      5,
      (x) => {
        add(x, "reserve", 3);
        cap(x, 3, "reserve");
      },
    ],
    [
      "over-reserve",
      C,
      (x) => {
        add(x, "reserve", 3);
        cap(x, 2, "reserve");
      },
    ],
    [
      "late-amend",
      8,
      (x) => {
        add(x, "amend", -3).recordedAt = day(23);
        cap(x, 2, "amend");
      },
    ],
  ])
    define("mixed", k, name, out, edit);
}
export const unsupported = [
  "currency conversion",
  "indirect survival bypass",
  "pooled multi-actor budget",
  "quorum alternatives",
  "automatic chained priority",
];
a("two-unresolved", C, (x) => {
  x.e.coSigners = [];
  add(x, "grant", 8);
});
g("three-ordered", C, (x) => {
  x.c.maximum = 12;
  add(x, "grant", 2);
  add(x, "grant", 3, null, 7);
});
s("valid-three-level", 8, (x) => {
  x.p.withdrawals = [];
  x.env.clauses = [];
  delegate(x.p, x.child, "Z");
  x.e.actor = "Z";
  cap(x).actor = "Z";
});
r("late-bridge", C, (x) => (x.c.effectiveAt = day(7)));
b("late-priority", C, (x) => (x.c.recordedAt = day(21)));
