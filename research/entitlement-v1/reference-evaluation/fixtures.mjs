import { createHash } from "node:crypto";
export const copy = structuredClone;
export const day = (n) => new Date(Date.UTC(2026, 2, n, 9)).toISOString();
export const scope = {
  tenant: "t",
  client: "c",
  project: "p",
  contract: "brochure",
  revision: "r1",
  obligation: "editing",
  service: "design",
  unit: "round",
  currency: null,
  start: "2026-03-01T00:00:00.000Z",
  endExclusive: "2026-04-01T00:00:00.000Z",
};
export const access = () => ({ allowed: true, scope: copy(scope) });
export const dated = (id, effectiveAt = scope.start) => ({
  id,
  scope: copy(scope),
  effectiveAt,
  recordedAt: effectiveAt,
});
export const digest = (text) => createHash("sha256").update(text).digest("hex");
export function source(p, id, text = id, time) {
  p.sources.push({
    ...dated(id, time),
    revision: "r1",
    text,
    sha256: digest(text),
  });
  return ref(id, text);
}
export function ref(sourceId, quote, prefix = "") {
  const startByte = Buffer.byteLength(prefix);
  return {
    sourceId,
    revision: "r1",
    quote,
    startByte,
    endByte: startByte + Buffer.byteLength(quote),
  };
}
export function mandate(p, action = "grant", fields = {}) {
  const id = fields.id ?? "m-" + action;
  const m = {
    ...dated(id),
    actor: "R",
    action,
    effect: "allow",
    controlling: false,
    untilExclusive: scope.endExclusive,
    maxPerAct: 8,
    target: null,
    parent: null,
    issuer: "ROOT",
    verified: true,
    mayDelegate: false,
    coSigners: [],
    proof: [source(p, id, "allow R " + action)],
    ...fields,
  };
  p.mandates.push(m);
  return m;
}
export function delegate(p, parent, actor) {
  parent.mayDelegate = true;
  return mandate(p, parent.action, {
    id: "via-" + actor,
    actor,
    parent: parent.id,
    issuer: parent.actor,
    effectiveAt: parent.effectiveAt,
  });
}
export function withdraw(p, fields = {}) {
  p.withdrawals.push({
    ...dated("withdraw", day(1)),
    mandate: "m-grant",
    verified: true,
    notice: "none",
    receivedAt: null,
    proof: [source(p, "notice", "withdraw R")],
    ...fields,
  });
}
export function act(
  p,
  id,
  action,
  units,
  target = null,
  time = day(p.events.length + 1),
) {
  const text = [action === "reserve" ? "hold" : action, units, target]
    .filter((x) => x !== null)
    .join(" ");
  const e = {
    ...dated(id, time),
    action,
    units,
    key: id,
    actor: "R",
    verified: true,
    sequence: p.events.length,
    target,
    coSigners: [],
    evidence: [source(p, id, text, time)],
  };
  p.events.push(e);
  if (!p.mandates.some((m) => m.action === action))
    mandate(p, action, { target });
  return e;
}
export function clocks(p, T, K) {
  Object.assign(p, { T, K });
  Object.assign(p.review, { T, K, recordedAt: K });
  Object.assign(
    p.sources.find((s) => s.id === "z"),
    {...dated("z", T < K ? T : K),recordedAt:K},
  );
}
export function packet() {
  const p = {
    version: 1,
    policy: "synthetic-v1",
    scope: copy(scope),
    sources: [],
    events: [],
    mandates: [],
    withdrawals: [],
    demand: 6,
  };
  const noon = "2026-03-20T12:00:00.000Z";
  p.review = {
    complete: true,
    rule: source(p, "q", "one batch one round"),
    precedence: source(p, "w", "r1 controls"),
    inventory: source(p, "z", "complete", noon),
  };
  clocks(p, noon, noon);
  act(p, "g", "grant", 8);
  return p;
}
export function seven(p) {
  for (const args of [
    ["h", "reserve", 5],
    ["a", "release", 2, "h"],
    ["b", "release", 1, "h"],
    ["x", "convert", 2, "h"],
    ["d", "consume", 3],
    ["r", "reverse", 1, "d"],
  ])
    act(p, ...args);
}
export function opposition(p, controlling = true) {
  const m = mandate(p, "grant", { id: "ban", effect: "deny", controlling });
  const s = p.sources.at(-1);
  s.text = "prohibit R grant";
  s.sha256 = digest(s.text);
  m.proof = [ref(s.id, s.text)];
  return m;
}
export const visible = (p, r) => r.effectiveAt <= p.T && r.recordedAt <= p.K;
export function omit(p) {
  const q = copy(p);
  for (const k of ["events", "sources", "mandates", "withdrawals"])
    q[k] = q[k].filter((r) => visible(p, r));
  return q;
}
