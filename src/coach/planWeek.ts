import { isoDay, acceptsLooseSessions, slotTrainingType, trainingTypeOf } from "./planning.ts";
import type { TrainingType } from "./planning.ts";
import type { PlanWeekEntry, SeasonPlan, WorkspaceSnapshot } from "./planning.ts";
import { scheduleIssue, saveCalendarSession } from "./weekCalendar.ts";

export function planWeekSource(workspace: WorkspaceSnapshot, scopeId: string) {
  const nodes = new Map(workspace.subplans.map((node) => [node.id, node]));
  let id = scopeId;
  while (id !== "root") {
    const node = nodes.get(id);
    if (!node) break;
    if (node.plan.planWeek !== undefined) return { id, plan: node.plan, entries: node.plan.planWeek };
    id = node.parentId;
  }
  const plan = workspace.rootPlan;
  return plan.planWeek === undefined ? undefined : { id: "root", plan, entries: plan.planWeek };
}

export function inheritedPlanWeek(workspace: WorkspaceSnapshot, scopeId: string) {
  if (scopeId === "root") return undefined;
  const parent = workspace.subplans.find(({ id }) => id === scopeId)?.parentId;
  return parent ? planWeekSource(workspace, parent) : undefined;
}

export function missingPlanWeekEntries(workspace: WorkspaceSnapshot, scope: SeasonPlan, scopeId: string, monday: number) {
  const group = scope.group || workspace.rootPlan.group;
  const signature = (date: string, activity: string, type: TrainingType, minute?: number) =>
    JSON.stringify([date, activity.trim().toLowerCase(), type, minute ?? null]);
  const existing = new Map<string, number>();
  for (const { plan } of workspace.subplans) {
    if (plan.kind !== "Trainingseinheit" || (plan.group || workspace.rootPlan.group) !== group) continue;
    const key = signature(plan.start, plan.slot?.activity || plan.title, trainingTypeOf(plan), plan.slot?.minute);
    existing.set(key, (existing.get(key) ?? 0) + 1);
  }
  return (planWeekSource(workspace, scopeId)?.entries ?? []).flatMap((entry) => {
    const date = isoDay(monday + entry.weekday);
    if (scheduleIssue(workspace, date, scope)) return [];
    const key = signature(date, entry.slot.activity, slotTrainingType(entry.slot), entry.slot.minute);
    const count = existing.get(key) ?? 0;
    if (count) { existing.set(key, count - 1); return []; }
    return [{ ...entry, date }];
  });
}

export function applyPlanWeek(workspace: WorkspaceSnapshot, scope: SeasonPlan, scopeId: string, monday: number) {
  if (!acceptsLooseSessions(scope)) return workspace;
  let next = workspace;
  for (const { date, slot } of missingPlanWeekEntries(workspace, scope, scopeId, monday)) {
    next = saveCalendarSession(next, date, slot, "", undefined, scopeId) ?? next;
  }
  return { ...next, activeNodeId: workspace.activeNodeId };
}

export function updatePlanWeek(plan: SeasonPlan, entries: PlanWeekEntry[] | undefined): SeasonPlan {
  const { planWeek, ...shared } = plan;
  return entries === undefined ? shared : { ...shared, planWeek: entries };
}
