import {
  setup,
  add,
  quantity,
  approval,
  cap,
  copy,
  day,
  source,
  opposition,
  continuity,
  chain,
  survival,
  digest,
  ref,
} from "./fixtures.mjs";
export const seed = 4302301;
export const names = [
  "permute",
  "retry",
  "futureK",
  "futureT",
  "removeRoot",
  "tighten",
  "unsigned",
  "deny",
  "repeat",
  "unrelated",
  "offset",
  "wrongTenant",
  "priorAbsent",
  "priorValid",
  "expiredChild",
  "splitProof",
];
export function* bases() {
  let state = seed;
  const rand = (n) =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) % n;
  for (let i = 0; i < 1250; i++) {
    const x = setup("cap"),
      g = 10 + rand(100000),
      h = 1 + rand(g - 2);
    quantity(x, g);
    x.p.demand = 1 + rand(g + 20);
    x.c.maximum = g;
    x.e.coSigners = ["S"];
    approval(x, g);
    add(x, "reserve", h);
    x.p.mandates.at(-1).maxPerAct = h;
    cap(x, h, "reserve");
    source(x.p, "note", "public note");
    yield { i, x, free: g - h };
  }
}
export function transform(base, name) {
  const x = copy(base),
    { p, e, m, c, env, a } = x;
  let outcome = "review",
    same = false;
  const block = () => (outcome = "clarify");
  switch (name) {
    case "permute":
      for (const list of [env.clauses, p.events, p.mandates, p.sources])
        list.reverse();
      same = true;
      break;
    case "retry":
      p.events.push(copy(e));
      break;
    case "futureK":
    case "futureT": {
      const y = cap(x, 1),
        axis = name === "futureK" ? "recordedAt" : "effectiveAt";
      y[axis] = p.sources.at(-1)[axis] = day(25);
      same = true;
      break;
    }
    case "removeRoot":
      p.mandates.shift();
      block();
      break;
    case "tighten":
      c.maximum--;
      block();
      break;
    case "unsigned":
      e.coSigners = [];
      block();
      break;
    case "deny":
      opposition(p).maxPerAct = e.units;
      outcome = "refuse";
      break;
    case "repeat":
      same = true;
      break;
    case "unrelated": {
      const s = p.sources.at(-1);
      s.text += " revised";
      s.sha256 = digest(s.text);
      break;
    }
    case "offset":
      c.effectiveAt = c.effectiveAt.replace("Z", "+00:00");
      block();
      break;
    case "wrongTenant":
      a.scope.tenant = "other";
      outcome = "unavailable";
      break;
    case "priorAbsent":
      m.scope.revision = "old";
      continuity(x);
      block();
      break;
    case "priorValid":
      m.scope.revision = "r0";
      continuity(x);
      break;
    case "expiredChild":
      chain(x);
      x.child.maxPerAct = e.units;
      x.child.untilExclusive = day(5);
      survival(x).child = "unrelated";
      block();
      break;
    case "splitProof":
      source(p, "accent", "é");
      c.proof = [{ ...ref("accent", "é"), startByte: 1 }];
      block();
      break;
    default:
      throw Error(name);
  }
  return { x, outcome, same };
}
