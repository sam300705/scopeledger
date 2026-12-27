// Counts are paired across the same frozen questions. Never compare rounded percentages.
const count = n => Number.isSafeInteger(n) && n >= 0
export function assess(r) {
  const hold = reason => ({decision:'hold', failures:[reason]})
  if (!r || !['answerable','unsupported','multi','rank1','rank2','rank3',
      'baselineHits','complete','falseHits','invalidCitations','scopeLeaks',
      'replayMismatches','seriousRegressions','families'].every(k => count(r[k])))
    return hold('missing or invalid count')
  const {answerable:a, unsupported:u, multi:m, rank1:x, rank2:y, rank3:z} = r
  const hits = x+y+z
  if (a+u < 2700 || u < 600 || m < 600 || r.families < 30 ||
      r.families > a+u || m > a || hits > a || r.baselineHits > a ||
      r.complete > Math.min(m,hits) || r.falseHits > u ||
      !Number.isSafeInteger((a+u)*100))
    return hold('inconsistent or undersized study')
  const checks = {
    recall: hits*100 >= 90*a,
    gain: (hits-r.baselineHits)*100 >= 5*a,
    mrr: (6*x+3*y+2*z)*5 >= 24*a,
    multiComplete: r.complete*5 >= 4*m,
    falseHits: r.falseHits*20 <= u,
    regressions: r.seriousRegressions === 0,
    citations: r.invalidCitations === 0,
    isolation: r.scopeLeaks === 0,
    replay: r.replayMismatches === 0
  }
  const failures = Object.keys(checks).filter(k => !checks[k])
  return {decision:failures.length ? 'hold' : 'research-review-only', failures}
}
