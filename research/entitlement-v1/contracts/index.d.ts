/** Experimental public fixture protocol. No I/O, sessions or commercial actions. */
export type UTC = string
export type Scope = {
  tenant: string, client: string, project: string, contract: string, revision: string,
  obligation: string, service: string, unit: string, currency: string | null,
  start: UTC, endExclusive: UTC
}
export type Ref = {
  sourceId: string, revision: string, startByte: number, endByte: number, quote: string
}
export type Dated = { id: string, scope: Scope, effectiveAt: UTC, recordedAt: UTC }
export type Source = Dated & { revision: string, text: string, sha256: string }
export type Action = 'grant' | 'amend' | 'reserve' | 'consume' | 'release' | 'convert' | 'reverse'
export type Act = Dated & {
  key: string, actor: string, verified: boolean, action: Action, units: number,
  sequence: number, target: string | null, coSigners: string[], evidence: Ref[]
}
export type Mandate = Dated & {
  actor: string, action: Action, effect: 'allow' | 'deny', controlling: boolean,
  untilExclusive: UTC, maxPerAct: number, target: string | null, parent: string | null,
  issuer: string, verified: boolean, mayDelegate: boolean, coSigners: string[], proof: Ref[]
}
export type Withdrawal = Dated & {
  mandate: string, verified: boolean, notice: 'none' | 'required',
  receivedAt: UTC | null, proof: Ref[]
}
export type Packet = {
  version: 1, policy: 'synthetic-v1', scope: Scope, T: UTC, K: UTC, demand: number,
  sources: Source[], events: Act[], mandates: Mandate[], withdrawals: Withdrawal[],
  review: { complete: boolean, T: UTC, K: UTC, recordedAt: UTC, rule: Ref,
            precedence: Ref, inventory: Ref }
}
export type Access = { scope: Scope, allowed: boolean }
export type Verdict = 'permitted' | 'denied' | 'unknown'
export type Finding = { event: string, verdict: Verdict, reason: string, supporting: Ref[], opposing: Ref[] }
export type Step = { event: string, granted: number, held: number, consumed: number, available: number }
export type Replay = { ok: false, reason: string } | { ok: true, steps: Step[] }
export type Decision = { outcome: 'unavailable' } | ({
  visibleDigest: string | null, T: UTC | null, K: UTC | null, findings: Finding[], reason: string
} & (
  { outcome: 'clarify' | 'refuse', amounts: null, question: string } |
  { outcome: 'review', amounts: { available: number, covered: number, excessForReview: number }, steps: Step[] }
))
export type Authorize = (act: Act, visible: Packet) => Finding
export type Project = (events: Act[]) => Replay
export type Resolve = (access: Access, load: () => Packet) => Decision
