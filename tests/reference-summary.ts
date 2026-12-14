import type { Change, Project } from "@/lib/domain";

type Filters = { filter: string; projectFilter: string; search: string; today: string };

export function total(list: Change[]) {
  return list.reduce((sum, change) => sum + change.amount, 0);
}

// Input is the full authorized snapshot of one workspace in a single currency.
export function summarize(changes: Change[], projects: Project[], options: Filters) {
  const { filter, projectFilter, search, today } = options;
  const clients = new Map(projects.map(project => [project.id, project.client]));
  const query = search.toLowerCase();
  const pending: Change[] = [];
  const approved: Change[] = [];
  const overdue: Change[] = [];
  const filtered: Change[] = [];
  const byProject = new Map<string, { count: number; approvedAmount: number }>();

  for (const change of changes) {
    const project = byProject.get(change.project_id) ?? { count: 0, approvedAmount: 0 };
    project.count++;
    const late = change.status === "pending" && change.due_date < today;
    if (change.status === "pending") pending.push(change);
    if (late) overdue.push(change);
    if (change.status === "approved" || change.status === "delivered") {
      approved.push(change);
      project.approvedAmount += change.amount;
    }
    byProject.set(change.project_id, project);

    if (filter !== "all" && !(filter === "overdue" ? late : change.status === filter)) continue;
    if (projectFilter !== "all" && projectFilter !== change.project_id) continue;
    const text = [change.title, clients.get(change.project_id)].join(" ");
    if (text.toLowerCase().includes(query)) filtered.push(change);
  }
  return { pending, approved, overdue, filtered, byProject };
}
