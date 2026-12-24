import {
  access,
  packet,
  act,
  mandate,
  delegate,
  withdraw,
  source,
  dated,
  day,
  opposition,
  copy,
  digest,
  ref,
} from "../../reference-evaluation/fixtures.mjs";
export * from "../../reference-evaluation/fixtures.mjs";
export function base() {
  const p = packet(),
    a = access(),
    e = p.events[0],
    m = p.mandates[0];
  e.effectiveAt = e.recordedAt = day(5);
  const env = { version: 2, packet: p, clauses: [] };
  return { a, p, e, m, env };
}
export function clause(x, kind, fields = {}) {
  const id = "term" + x.env.clauses.length;
  const c = {
    ...dated(id, day(2)),
    kind,
    verified: true,
    proof: [source(x.p, id, "Public " + kind + " § " + id)],
    ...fields,
  };
  x.env.clauses.push(c);
  return c;
}
export const cap = (x, maximum = 8, action = "grant") =>
  clause(x, "cap", { actor: "R", action, maximum });
export const approval = (x, threshold = 8, signer = "S") =>
  clause(x, "approval", { actor: "R", action: "grant", threshold, signer });
export const survival = (x) =>
  clause(x, "survival", { child: "via-U", withdrawal: "withdraw" });
export const continuity = (x) =>
  clause(x, "continuity", { mandate: "m-grant", priorRevision: "r0" });
export const priority = (x) =>
  clause(x, "priority", { displaced: "ban", controlling: "m-grant" });
export function revoke(x, id = "withdraw", mandate = "m-grant", n = 4) {
  x.p.withdrawals.push({
    ...dated(id, day(n)),
    mandate,
    verified: true,
    notice: "none",
    receivedAt: null,
    proof: [source(x.p, "w-" + id, "withdraw " + mandate)],
  });
  return x.p.withdrawals.at(-1);
}
export function chain(x) {
  x.child = delegate(x.p, x.m, "U");
  x.child.effectiveAt = x.child.recordedAt = day(3);
  x.e.actor = "U";
  x.w = revoke(x);
}
export function setup(kind) {
  const x = base();
  if (kind === "survival") chain(x);
  if (kind === "continuity") x.m.scope.revision = "r0";
  if (kind === "priority") x.ban = opposition(x.p, false);
  if (kind === "approval") x.e.coSigners = ["S"];
  x.c = { cap, approval, survival, continuity, priority }[kind](x);
  return x;
}
export function add(x, action = "grant", units = 2, target = null, n = 6) {
  return act(x.p, "event" + x.p.events.length, action, units, target, day(n));
}
export function quantity(x, n) {
  x.e.units = x.m.maxPerAct = n;
  const s = x.p.sources.find((r) => r.id === "g");
  s.text = "grant " + n;
  s.sha256 = digest(s.text);
  x.e.evidence = [ref("g", s.text)];
}
export const change = (k) =>
  k === "start"
    ? day(1)
    : k === "endExclusive"
      ? day(27)
      : k === "currency"
        ? "USD"
        : "other";
export const kinds = ["cap", "approval", "survival", "continuity", "priority"];
