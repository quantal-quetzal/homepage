import { calendarText, sessionLevel, trainingTypeOf } from "./planning.ts";
import type { PlanNode, SeasonPlan, WorkspaceSnapshot } from "./planning.ts";

export const trainingBlockTitle = "Trainingsausarbeitung (Markdown)";

export function forChat(plan: SeasonPlan) {
  const { adjustments, individualNote, loadZone, loadGuidance, slot, planWeek, trainingText, seriesHints, trainingDays, seasonHighlights, mesoPhase, phaseWindows, trainingType, volumeMode, customizedWeek, ...shared } = plan;
  // Athlete-specific corrections and legacy private notes stay local.
  void adjustments;
  void slot;
  void planWeek;
  void individualNote;
  void loadZone;
  void loadGuidance;
  void seriesHints;
  void trainingDays;
  void seasonHighlights;
  void mesoPhase;
  void phaseWindows;
  void trainingType;
  void volumeMode;
  void customizedWeek;
  return { ...shared, dates: calendarText(plan), blocks: sessionLevel(plan)
    ? [{ title: trainingBlockTitle, dates: "", focus: "", detail: trainingText ?? "", individualNote: "" }]
    : shared.blocks.map(({ loadZone: _loadZone, ...block }) => ({ ...block, individualNote: "" })) };
}

export function contextForChat(workspace: WorkspaceSnapshot) {
  const { rootPlan, subplans, activeNodeId } = workspace;
  const byId = new Map(subplans.map((node) => [node.id, node]));
  const active = byId.get(activeNodeId);
  const related = new Set<PlanNode>();
  if (active) {
    for (let node: PlanNode | undefined = active; node; node = byId.get(node.parentId)) related.add(node);
    const siblings = subplans.filter((node) => node.parentId === active.parentId)
      .sort((a, b) => a.plan.start.localeCompare(b.plan.start));
    const index = siblings.indexOf(active);
    for (const node of siblings.slice(Math.max(0, index - 1), index + 2)) related.add(node);
    // Include recent sessions from the same group across week boundaries.
    const activePlan = active.plan;
    if (sessionLevel(activePlan) && activePlan.start) {
      const recent = subplans.filter((node) => node.id !== active.id && sessionLevel(node.plan) && node.plan.start &&
        node.plan.start < activePlan.start && trainingTypeOf(node.plan) === "swim" &&
        (activePlan.group.trim() ? node.plan.group.trim() === activePlan.group.trim() : node.parentId === active.parentId))
        .sort((a, b) => b.plan.start.localeCompare(a.plan.start)).slice(0, 5);
      for (const node of recent) related.add(node);
    }
  }
  for (const node of subplans.filter((node) => node.parentId === activeNodeId).slice(0, 30)) related.add(node);
  return { root: forChat(rootPlan), subplans: [...related].map((node) => ({ ...node, plan: forChat(node.plan) })), activeNodeId };
}

