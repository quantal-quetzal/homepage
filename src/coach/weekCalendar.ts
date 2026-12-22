import { branchNodes, dayValue, emptyPlan, newPlanId, periodIssue, slotTrainingType } from "./planning.ts";
import type { PlanNode, SeasonPlan, SessionSlot, WorkspaceSnapshot } from "./planning.ts";
import { destinations, placeSessions } from "./quickPlanning.ts";

export function timeLabel(minute: number) {
  return `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
}

export function minuteValue(value: string) {
  if (!/^\d{2}:\d{2}$/.test(value)) return undefined;
  const [hours, minutes] = value.split(":").map(Number);
  return hours! < 24 && minutes! < 60 ? hours! * 60 + minutes! : undefined;
}

export function snapMinutes(value: number) {
  return Math.round(value / 15) * 15;
}

export function visibleDuration(slot: SessionSlot) {
  return slot.duration ?? Math.min(60, 1440 - (slot.minute ?? 0));
}

export function scheduleIssue(workspace: WorkspaceSnapshot, date: string, scope = workspace.rootPlan) {
  if (date && !Number.isFinite(dayValue(date))) return "Wähle ein gültiges Datum.";
  const entry: SeasonPlan = { ...emptyPlan, kind: "Trainingseinheit", start: date, end: date };
  return periodIssue(entry, scope) || periodIssue(entry, workspace.rootPlan);
}

export function saveCalendarSession(
  workspace: WorkspaceSnapshot, date: string, slot: SessionSlot, title: string, original?: PlanNode, scopeId = "root",
) {
  const scope = workspace.subplans.find(({ id }) => id === scopeId)?.plan ?? workspace.rootPlan;
  const plan: SeasonPlan = {
    ...(original?.plan ?? { ...emptyPlan, group: scope.group, kind: "Trainingseinheit" }),
    start: date, end: date, title: title.trim() || slot.activity.trim() || "Einheit",
    trainingType: original?.plan.trainingType ?? slotTrainingType(slot),
    slot: { ...slot, activity: slot.activity.trim() },
  };
  if (scheduleIssue(workspace, date, scope)) return null;
  const branch = scopeId === "root" ? null : new Set(branchNodes(workspace.subplans, scopeId).map(({ id }) => id));
  const options = date ? destinations(workspace, plan).filter(({ id }) => !branch || branch.has(id)) : [];
  const previous = original && workspace.subplans.find(({ id }) => id === original.parentId);
  const preferred = previous && !periodIssue(plan, previous.plan) ? previous.id : undefined;
  const destination = preferred ?? (options.length === 1 ? options[0]!.id : scopeId);
  if (!date) {
    const node = { id: original?.id ?? newPlanId(), parentId: destination, plan };
    return { ...workspace, activeNodeId: node.id, subplans: original ?
      workspace.subplans.map((item) => item.id === node.id ? node : item) : [...workspace.subplans, node] };
  }
  return placeSessions(workspace, [{ plan, destination, ...(original ? { id: original.id } : {}) }], newPlanId);
}

export function arrangeTimedSessions(nodes: PlanNode[]) {
  const sessions = nodes.flatMap((node) => {
    const slot = node.plan.slot;
    return slot?.minute === undefined ? [] : [{ node, start: slot.minute, end: slot.minute + visibleDuration(slot), lane: 0, lanes: 1 }];
  }).sort((a, b) => a.start - b.start || b.end - a.end);
  let group: typeof sessions = [];
  let laneEnds: number[] = [];
  let end = 0;
  const flush = () => {
    for (const entry of group) entry.lanes = laneEnds.length;
    group = [];
    laneEnds = [];
  };
  for (const entry of sessions) {
    if (entry.start >= end) flush();
    let lane = laneEnds.findIndex((previous) => previous <= entry.start);
    if (lane < 0) lane = laneEnds.length;
    laneEnds[lane] = entry.end;
    entry.lane = lane;
    group.push(entry);
    end = Math.max(end, entry.end);
  }
  flush();
  return sessions;
}
