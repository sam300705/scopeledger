import { measure,summarize } from './index.mjs'

export function breakdown(retrieve) {
  const {report,details}=measure(retrieve)
  const families={}
  const failures={}
  const falsePositives=[]
  for (const [family,group] of Object.entries(Object.groupBy(details,d=>d.family))) {
    families[family]=summarize(group)
    for (const d of group) {
      if (!d.goldCount && d.any) falsePositives.push(d.index)
      const reason=d.error ?? (!d.goldCount ? d.any?'falsePositive':null :
        !d.any?'abstention':!d.coverage?'miss':d.coverage<1?'partial':d.rr<1?'late':null)
      if (reason) failures[reason] ??= d
    }
  }
  return {report,families,falsePositives,firstExamples:failures,
    invalid:details.filter(d=>d.error),accepted:report.invalidHits===0}
}
