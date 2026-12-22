import { calendarRange, clipRange, orderedPlans, unitDate } from "./calendar.ts";
import type { DateRange } from "./calendar.ts";
import { blockedText, mondayOf, isTarget, calendarText, childDrafts, competitionDates, dayValue, emptyPlan, eventsForPeriod, isoDay, recommendedChildCount } from "./planning.ts";
import type { PlanKind, PlanNode, SeasonPlan, WorkspaceSnapshot } from "./planning.ts";
import { defaultWindows, macroPhaseDrafts, seasonMacroDrafts } from "./periodization.ts";

export function localDay(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

const weekday = (day: number) => ((day + 3) % 7 + 7) % 7;

export function calendarWeek(day: number): DateRange {
  const offset = weekday(day);
  return { start: day - offset, end: day - offset + 6 };
}

const contains = (range: DateRange, day: number) => range.start <= day && day <= range.end;
const includesDay = ({ first, last }: { first: number; last: number }, day: number) => first <= day && day <= last;
const rhythm = (plan: SeasonPlan) => Number.isSafeInteger(plan.microcycleDays) && plan.microcycleDays > 0 ? Math.min(7, plan.microcycleDays) : 7;

function eventText(workspace: WorkspaceSnapshot, id: string) {
  const dates = [blockedText(workspace.rootPlan)];
  const byId = new Map(workspace.subplans.map((node) => [node.id, node]));
  for (let node = byId.get(id); node; node = byId.get(node.parentId)) dates.push(blockedText(node.plan));
  return [...new Set(dates.flatMap((text) => text.split(/\r?\n/)).filter(Boolean))].join("\n");
}

function inRange(node: PlanNode, range: DateRange) {
  const bounds = calendarRange(node.plan);
  return bounds && clipRange(bounds, range);
}

export function planningContext(workspace: WorkspaceSnapshot, week: DateRange, day: number) {
  const ranks: PlanKind[][] = [
    ["Mehrjahresplanung", "Jahresplan", "Saisonplan"], ["Makrozyklus"], ["Mesoplan"], ["Mikrozyklus"],
  ];
  const plans = orderedPlans(workspace.subplans);
  const preference = (a: PlanNode, b: PlanNode) => {
    const ar = inRange(a, week)!;
    const br = inRange(b, week)!;
    return Number(contains(br, day)) - Number(contains(ar, day)) ||
      (br.end - br.start) - (ar.end - ar.start) || ar.start - br.start;
  };
  const micros = plans.filter((node) => node.plan.kind === "Mikrozyklus" && inRange(node, week)).sort(preference);
  const mesos = plans.filter((node) => node.plan.kind === "Mesoplan" && inRange(node, week)).sort(preference);
  const target = micros[0] ?? mesos[0];
  const deepest = target ?? [...ranks].reverse().map((kinds) =>
    plans.filter((node) => kinds.includes(node.plan.kind) && inRange(node, week)).sort(preference)[0]).find(Boolean);
  const byId = new Map(plans.map((node) => [node.id, node]));
  const phases: PlanNode[] = [];
  for (let phase = deepest; phase; phase = byId.get(phase.parentId)) phases.unshift(phase);
  const sessions = plans.filter((node) => node.plan.kind === "Trainingseinheit" && contains(week, unitDate(node.plan)));
  const lines = [...new Set([calendarText(workspace.rootPlan), ...plans.map((node) => calendarText(node.plan))].flatMap((text) => text.split(/\r?\n/)))].join("\n");
  const events = eventsForPeriod(lines, isoDay(week.start), isoDay(week.end));
  const nextEvent = competitionDates(lines).filter((event) => Number.isFinite(event.first) && event.last >= day).sort((a, b) => a.first - b.first)[0];
  return { phases, micros, sessions, events, nextEvent, target, nextPlan: plans.find((node) => node.plan.start && dayValue(node.plan.start) > week.end) };
}

function sessionCandidates(frame: SeasonPlan, existing: SeasonPlan[], range: DateRange, dates: string, notBefore = range.start) {
  const fullWeekCount = Number(frame.sessions || frame.trainingDays?.length || 0);
  const frequency = Number.isFinite(fullWeekCount) ? Math.min(14, Math.max(0, Math.round(fullWeekCount))) : 0;
  const length = range.end - range.start + 1;
  const available = Array.from({ length }, (_, index) => range.start + index).filter((day) =>
    !frame.trainingDays?.length || frame.trainingDays.includes(weekday(day)));
  const targetCount = frame.trainingDays?.length ? Math.min(frequency, available.length) : Math.round(frequency * length / 7);
  const remaining = Math.max(0, targetCount - existing.length);
  const occupied = new Set(existing.map(unitDate));
  const events = eventsForPeriod(dates, isoDay(range.start), isoDay(range.end));
  const days = available.filter((day) => day >= notBefore && !occupied.has(day) && !events.some((event) => includesDay(event, day)));
  const count = Math.min(days.length, remaining);
  return Array.from({ length: count }, (_, index): SeasonPlan => {
    const day = isoDay(days[Math.floor(index * days.length / count)]!);
    return {
      ...emptyPlan, kind: "Trainingseinheit", title: `Trainingseinheit ${existing.length + index + 1}`,
      start: day, end: day, group: frame.group, goal: frame.goal, constraints: frame.constraints,
    };
  });
}

export type WeeklyEdit = { id: string; plan: SeasonPlan };

export type WeeklyDraft = { parent: PlanNode; micro: SeasonPlan | null; sessions: SeasonPlan[]; frequency: string; trainingDays: number[] };

export function draftWeek(workspace: WorkspaceSnapshot, target: PlanNode, week: DateRange, frequency: string, trainingDays = target.plan.trainingDays ?? workspace.rootPlan.trainingDays ?? [], notBefore = week.start): WeeklyDraft | null {
  const frame = calendarRange(target.plan);
  const overlap = frame && clipRange(frame, week);
  if (!overlap) return null;
  const dates = eventText(workspace, target.id);
  if (target.plan.kind === "Mikrozyklus") {
    const existing = workspace.subplans.filter((node) => node.parentId === target.id &&
      (!Number.isFinite(unitDate(node.plan)) || contains(overlap, unitDate(node.plan))));
    return {
      parent: target, micro: null, frequency, trainingDays,
      sessions: sessionCandidates({ ...target.plan, sessions: frequency, trainingDays }, existing.map((node) => node.plan), overlap, dates, notBefore),
    };
  }
  if (target.plan.kind !== "Mesoplan") return null;
  const siblings = workspace.subplans.filter((node) => node.parentId === target.id);
  const available = Array.from({ length: overlap.end - overlap.start + 1 }, (_, index) => overlap.start + index)
    .filter((day) => day >= notBefore && !siblings.some((node) => {
      const bounds = calendarRange(node.plan);
      return bounds && contains(bounds, day);
    }));
  const start = available[0];
  if (start === undefined) return null;
  let end = start;
  while (end - start + 1 < rhythm(target.plan) && available.includes(end + 1)) end++;
  const micro: SeasonPlan = {
    ...target.plan, kind: "Mikrozyklus", title: `Mikrozyklus ${siblings.length + 1}`, start: isoDay(start), end: isoDay(end),
    sessions: frequency, trainingDays, dates: eventsForPeriod(target.plan.dates, isoDay(start), isoDay(end)).map(({ line }) => line).join("\n"),
    blocks: [],
  };
  delete micro.seasonHighlights;
  delete micro.planWeek;
  delete micro.mesoPhase;
  delete micro.adjustments;
  micro.individualNote = "";
  return { parent: target, micro, frequency, trainingDays, sessions: sessionCandidates(micro, [], { start, end }, dates) };
}

export function createWeeklyNodes(draft: WeeklyDraft, sessions: SeasonPlan[], makeId: () => string): PlanNode[] {
  const micro = draft.micro ? { id: makeId(), parentId: draft.parent.id, plan: draft.micro } : null;
  return [...(micro ? [micro] : []), ...sessions.map((plan) => ({ id: makeId(), parentId: micro?.id ?? draft.parent.id, plan }))];
}

function seasonNode(workspace: WorkspaceSnapshot) {
  return workspace.subplans.find((node) => node.id === workspace.activeNodeId && (node.plan.kind === "Jahresplan" || node.plan.kind === "Saisonplan"))
    ?? { id: "root", parentId: "", plan: workspace.rootPlan };
}

export function prepareOpeningWeeks(draft: WorkspaceSnapshot, today: number): WorkspaceSnapshot {
  const workspace = { ...draft, subplans: [...draft.subplans] };
  const season = seasonNode(workspace);
  const span = calendarRange(season.plan);
  if (!span) return workspace;
  const start = Math.max(today, span.start);
  const ids = new Set(workspace.subplans.map(({ id }) => id));
  let index = 0;
  const makeId = () => {
    let candidate = `einstieg-${++index}`;
    while (ids.has(candidate)) candidate = `einstieg-${++index}`;
    ids.add(candidate);
    return candidate;
  };
  for (const offset of [0, 7]) {
    const day = offset ? calendarWeek(start).start + offset : start;
    if (day > span.end) break;
    const week = calendarWeek(day);
    const target = planningContext(workspace, week, day).target;
    if (target?.plan.kind !== "Mesoplan") continue;
    const proposal = draftWeek(workspace, target, { ...week, start: Math.max(week.start, start) }, target.plan.sessions);
    if (!proposal) continue;
    workspace.subplans.push(...createWeeklyNodes(proposal, [], makeId));
    const entries = proposeSessions(workspace, week, target.plan, start).flatMap((plan) => {
      const options = destinations(workspace, plan);
      return options.length === 1 ? [{ plan, destination: options[0]!.id }] : [];
    });
    workspace.subplans = placeSessions(workspace, entries, makeId).subplans;
  }
  return workspace;
}

export function draftSeason(rootPlan: SeasonPlan, today: number, prepareWeeks: boolean, windows = defaultWindows): WorkspaceSnapshot {
  const workspace: WorkspaceSnapshot = { rootPlan, subplans: [], activeNodeId: "root" };
  let id = 0;
  const add = (parent: string, drafts: SeasonPlan[]) => {
    const nodes = drafts.map((plan) => ({ id: `entwurf-${++id}`, parentId: parent, plan }));
    workspace.subplans.push(...nodes);
    return nodes;
  };
  const bounds = calendarRange(rootPlan);
  if (!bounds) return workspace;
  if (rootPlan.kind === "Mehrjahresplanung") {
    const conventional = childDrafts(rootPlan, recommendedChildCount(rootPlan, 0), 0, true);
    // Keep multi-day events together when they cross a calendar-year boundary.
    const windows = conventional.map((plan) => ({ ...plan }));
    for (let index = 0; index + 1 < windows.length; index++) {
      const current = windows[index]!;
      const following = windows[index + 1]!;
      for (const event of rootPlan.seasonHighlights ?? []) {
        const last = event.end || event.start;
        if (isTarget(event) && event.start && event.start <= current.end && current.end < last && last < following.end) {
          current.end = isoDay(mondayOf(dayValue(last)) + 6);
          following.start = isoDay(dayValue(current.end) + 1);
        }
      }
    }
    const seasons = add("root", windows.map((plan) => ({
      ...plan, seasonHighlights: (rootPlan.seasonHighlights ?? []).filter(({ start }) => start >= plan.start && start <= plan.end),
    })));
    const selected = seasons.find((node) => dayValue(node.plan.end) >= today) ?? seasons[0];
    if (!selected) return workspace;
    workspace.activeNodeId = selected.id;
  }
  const season = seasonNode(workspace);
  const macros = add(season.id, seasonMacroDrafts(season.plan, windows));
  for (const macro of macros) add(macro.id, macroPhaseDrafts({
    ...macro.plan,
    sessions: season.plan.sessions,
    weeklyVolume: season.plan.weeklyVolume,
    volumeUnit: season.plan.volumeUnit,
    ...(season.plan.trainingDays ? { trainingDays: season.plan.trainingDays } : {}),
  }, windows));
  return prepareWeeks ? prepareOpeningWeeks(workspace, today) : workspace;
}

// A calendar week may cross several cycles. Count the group once and resolve
// the parent for each date separately, including dates edited in the preview.
function sameContext(workspace: WorkspaceSnapshot, plan: SeasonPlan, frame: SeasonPlan) {
  const root = workspace.rootPlan;
  return (plan.group || root.group) === (frame.group || root.group);
}

export function weekSchedule(workspace: WorkspaceSnapshot, frame: SeasonPlan, week: DateRange) {
  const nodes = new Map(workspace.subplans.map((node) => [node.id, node]));
  let node = workspace.subplans.find((node) => node.plan === frame);
  const levels = [frame];
  while (node) {
    node = nodes.get(node.parentId);
    if (node) levels.push(node.plan);
  }
  if (frame !== workspace.rootPlan) levels.push(workspace.rootPlan);
  const configured = levels.find((plan) => plan.trainingDays !== undefined || plan.sessions);
  if (configured) return { days: configured.trainingDays ?? [], frequency: configured.sessions };

  const previous = weekSessions(workspace, calendarWeek(week.start - 1), frame);
  const days = [...new Set(previous.map(({ plan }) => weekday(unitDate(plan))))].sort((a, b) => a - b);
  return { days, frequency: "" };
}

export function weekSessions(workspace: WorkspaceSnapshot, week: DateRange, frame: SeasonPlan) {
  return orderedPlans(workspace.subplans).filter(({ plan }) => plan.kind === "Trainingseinheit" &&
    contains(week, unitDate(plan)) && sameContext(workspace, plan, frame));
}

export function destinations(workspace: WorkspaceSnapshot, plan: SeasonPlan) {
  const covering = workspace.subplans.filter((node) =>
    node.plan.start && node.plan.start <= plan.start && node.plan.end >= plan.start);
  const occupied = new Set(covering.filter((node) => node.plan.kind === "Mikrozyklus").map((node) => node.parentId));
  return covering.filter((node) => sameContext(workspace, node.plan, plan) &&
    (node.plan.kind === "Mikrozyklus" || (node.plan.kind === "Mesoplan" && !occupied.has(node.id))));
}

export function proposeSessions(workspace: WorkspaceSnapshot, week: DateRange, frame: SeasonPlan, notBefore: number) {
  const root = workspace.rootPlan;
  const span = { start: root.start ? Math.max(dayValue(root.start), week.start) : week.start,
    end: root.end ? Math.min(dayValue(root.end), week.end) : week.end };
  if (span.start > span.end) return [];
  const existing = weekSessions(workspace, week, frame);
  const dates = [blockedText(root)];
  for (let day = span.start; day <= span.end; day++) {
    const start = isoDay(day);
    for (const node of destinations(workspace, { ...frame, start })) {
      if (eventsForPeriod(eventText(workspace, node.id), start, start).length) dates.push(start);
    }
  }
  return sessionCandidates(frame, existing.map((node) => node.plan), span, dates.join("\n"), notBefore)
    .map((plan) => {
      const options = destinations(workspace, plan);
      const parent = options.length === 1 ? options[0]?.plan : undefined;
      return { ...plan, goal: parent?.goal ?? "", constraints: parent?.constraints ?? root.constraints };
    });
}

export type SessionPlacement = { plan: SeasonPlan; destination: string; id?: string };

export function placeSessions(workspace: WorkspaceSnapshot, entries: SessionPlacement[], makeId: () => string) {
  const next = { ...workspace, subplans: [...workspace.subplans] };
  for (const { plan, destination, id } of [...entries].sort((a, b) => a.plan.start.localeCompare(b.plan.start))) {
    let parentId = destination;
    const target = next.subplans.find((node) => node.id === destination);
    if (target?.plan.kind === "Mesoplan") {
      const match = destinations(next, plan).find((node) => node.parentId === destination && node.plan.kind === "Mikrozyklus");
      if (match) parentId = match.id;
      else {
        const day = unitDate(plan);
        const week = calendarWeek(day);
        const draft = draftWeek(next, target, week, target.plan.sessions, target.plan.trainingDays, day);
        if (!draft?.micro || draft.micro.start !== plan.start) throw new Error("Kein freier Zeitraum für den Mikrozyklus.");
        parentId = makeId();
        next.subplans.push({ id: parentId, parentId: destination, plan: draft.micro });
      }
    }
    const node = { id: id ?? makeId(), parentId, plan };
    if (id) next.subplans = next.subplans.map((current) => current.id === id ? node : current);
    else next.subplans.push(node);
    next.activeNodeId = node.id;
  }
  return next;
}
