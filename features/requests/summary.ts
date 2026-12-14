import type { ProjectMetrics } from "@/lib/domain";

export function dashboardTotals(metrics: ProjectMetrics[]) {
  const totals = {
    count: 0, pendingCount: 0, pendingAmount: 0, approvedAmount: 0,
    minutes: 0, overdueCount: 0, overdueAmount: 0,
  };
  for (const project of metrics) {
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += project[key];
  }
  return { ...totals, byProject: new Map(metrics.map(row => [row.project_id, row])) };
}
