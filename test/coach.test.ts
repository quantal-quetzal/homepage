import assert from "node:assert/strict";
import test from "node:test";
import { canAsk, validModelTerms } from "../src/coach/interpretation.ts";
import { defaultPrintView } from "../src/coach/printView.ts";
import { applyPlanWeek, inheritedPlanWeek, planWeekSource, updatePlanWeek } from "../src/coach/planWeek.ts";
import { saveCalendarSession } from "../src/coach/weekCalendar.ts";
import { macroGaps, moveMacro, moveMacroByWeek, proposeMacros, timelineWeeks } from "../src/coach/macroTimeline.ts";
import { localSeriesTerms, matchingReadings, withReadings } from "../src/coach/series.ts";
import { calendarEvents, calendarRange, clipRange, rangeScale, timelinePosition, unitDate } from "../src/coach/calendar.ts";
import { checkTrainingText, renderPlainTrainingText, renderTrainingText } from "../src/coach/markdown.ts";
import { continueMarkdownLine } from "../src/coach/markdownEditing.ts";
import { contextForChat, forChat } from "../src/coach/assistantContext.ts";
import { acceptAssistantRewrite, newAssistantIssues, reviewAssistantDraft } from "../src/coach/assistantReview.ts";
import { highlightIssues, macroPhaseDrafts, seasonMacroDrafts } from "../src/coach/periodization.ts";
import { destinations, weekSchedule, proposeSessions, placeSessions, calendarWeek, createWeeklyNodes, draftSeason, draftWeek, planningContext } from "../src/coach/quickPlanning.ts";
import {
  automaticSessionVolume, blocksToMarkdown, childDrafts, competitionDates, copyMicrocycleContents, dateLabel, dayValue, emptyPlan, ensureMesoWeeks, eventsForPeriod, hasTrainingPlan, isEmptyAutomaticWeek, saveSessionText, shortDateLabel, slotTrainingType, trainingTypeOf,
  periodIssue, readWorkspace, recommendedChildCount, serializeWorkspace, weekInputDate, weekInputValue,
} from "../src/coach/planning.ts";
import type { PlanNode, SeasonPlan, WorkspaceSnapshot } from "../src/coach/planning.ts";

const saison: SeasonPlan = {
  ...emptyPlan, title: "Rettungssport", start: "2027-01-04", end: "2027-06-27", weeklyVolume: "12",
  volumeUnit: "km/Woche", sessions: "3", goal: "Technik festigen",
  dates: "20.03.2027 Wettkampf\n12.–13. Juni 2027 · Wettkampf\nTermin offen\n31.02.2027 · Fehler",
};

test("assistant context includes recent matching swim sessions across weeks and excludes private notes", () => {
  const session = (title: string, start: string, group: string, type: "swim" | "strength" = "swim"): SeasonPlan => ({
    ...emptyPlan, kind: "Trainingseinheit", title, start, end: start, group, trainingType: type,
    trainingText: `200 m ${title}`, individualNote: "privat",
    adjustments: [{ id: "a", athlete: "Name", volume: "", zone: "", note: "privat" }],
  });
  const workspace: WorkspaceSnapshot = { rootPlan: saison, activeNodeId: "current", subplans: [
    { id: "old-week", parentId: "root", plan: { ...emptyPlan, kind: "Mikrozyklus" } },
    { id: "week", parentId: "root", plan: { ...emptyPlan, kind: "Mikrozyklus" } },
    { id: "previous", parentId: "old-week", plan: session("Technik", "2027-01-03", "A") },
    { id: "other-group", parentId: "old-week", plan: session("Andere", "2027-01-04", "B") },
    { id: "strength", parentId: "old-week", plan: session("Kraft", "2027-01-05", "A", "strength") },
    { id: "current", parentId: "week", plan: session("Aktuell", "2027-01-10", "A") },
  ] };
  const context = contextForChat(workspace);
  assert(context.subplans.some(({ id }) => id === "previous"));
  assert(!context.subplans.some(({ id }) => id === "other-group" || id === "strength"));
  assert(!JSON.stringify(context).includes("privat"));
  assert.match(JSON.stringify(forChat(workspace.subplans[2]!.plan)), /200 m Technik/);
});

test("season drafts follow dated competitions and preserve undated parent entries", () => {
  const count = recommendedChildCount(saison, 0);
  assert.equal(count, 3);
  assert.deepEqual(childDrafts(saison, count, 0, true).map(({ start, end, dates }) => [start, end, dates]), [
    ["2027-01-04", "2027-03-20", "20.03.2027 Wettkampf"],
    ["2027-03-21", "2027-06-13", "12.–13. Juni 2027 · Wettkampf"],
    ["2027-06-14", "2027-06-27", ""],
  ]);
  assert.equal(competitionDates(saison.dates).filter(({ first }) => !Number.isFinite(first)).length, 2);
  assert.match(saison.dates, /Termin offen/);
  assert.equal(eventsForPeriod(saison.dates, "2027-06-13", "2027-06-15").length, 1);
});

test("microcycles use inclusive calendar days across a daylight-saving boundary", () => {
  const meso: SeasonPlan = { ...saison, kind: "Mesoplan", start: "2027-03-25", end: "2027-04-03", microcycleDays: 4 };
  const cycles = childDrafts(meso, recommendedChildCount(meso, 0), 0, true);
  assert.deepEqual(cycles.map(({ start, end }) => [start, end]), [
    ["2027-03-25", "2027-03-28"], ["2027-03-29", "2027-04-01"], ["2027-04-02", "2027-04-03"],
  ]);
  const units = childDrafts(cycles[0]!, 4, 0, true);
  assert.ok(units.every((unit) => unit.start === unit.end && !unit.weeklyVolume && !unit.sessions));
  assert.equal(childDrafts(meso, 1, 3, true)[0]?.start, "");
});

test("a microcycle template copies the training text, with shifted dates and private records cleared", () => {
  const source: PlanNode = { id: "old", parentId: "meso", plan: { ...saison, kind: "Mikrozyklus" } };
  const session: PlanNode = {
    id: "session", parentId: source.id,
    plan: { ...saison, kind: "Trainingseinheit", start: "2027-01-07", end: "2027-01-07" },
  };
  session.plan.trainingText = "## Hauptteil\n\n- Technik";
  session.plan.individualNote = "Privat";
  const target: PlanNode = { ...source, id: "new", plan: { ...source.plan, start: "2027-01-11", end: "2027-01-17" } };
  const [copiedSession] = copyMicrocycleContents([source, session], source, target);
  assert.equal(copiedSession?.parentId, target.id);
  assert.equal(copiedSession?.plan.start, "2027-01-14");
  assert.equal(copiedSession?.plan.trainingText, session.plan.trainingText);
  assert.equal(copiedSession?.plan.individualNote, "");
});

test("import supports older backups and rejects duplicate, orphaned and cyclic references", () => {
  const input = {
    plan: { ...saison, volumeUnit: "Einheiten/Woche", weeklyVolume: "3", sessions: "" },
    subplans: [{ id: "macro", parentId: "root", plan: { ...saison, kind: "Makrozyklus" as const } }],
    activeNodeId: "missing",
  };
  const restored = readWorkspace(input);
  assert.equal(restored.rootPlan.sessions, "3");
  assert.equal(restored.rootPlan.weeklyVolume, "");
  assert.equal(restored.activeNodeId, "root");
  assert.throws(() => readWorkspace({ ...input, version: 5 }));
  assert.throws(() => readWorkspace({ ...input, subplans: [...input.subplans, ...input.subplans] }));
  for (const parentId of ["orphan", "macro"]) {
    assert.throws(() => readWorkspace({ ...input, subplans: [{ ...input.subplans[0], parentId }] }));
  }
  assert.throws(() => readWorkspace({ ...input, plan: { ...input.plan, start: "2027-02-31" } }));
  assert.ok(periodIssue({ ...saison, start: "2026-01-01" }, saison));
});

test("legacy training plan leaves retain text and private fields without restoring removed records", () => {
  const unit = { ...saison, kind: "Trainingseinheit", start: "2027-03-20", end: "2027-03-20", trainingText: "## Vorhanden" };
  const early = { id: "macro", parentId: "root", plan: { ...saison, kind: "Makrozyklus" } };
  const meso = { id: "meso", parentId: "macro", plan: { ...saison, kind: "Mesoplan" } };
  const micro = { id: "micro", parentId: "meso", plan: { ...saison, kind: "Mikrozyklus" } };
  const leaf = { id: "text", parentId: "unit", plan: {
    ...unit, trainingText: undefined, kind: "Trainingsplan", title: "Alt",
    blocks: [{ title: "Hauptteil", focus: "A & B", detail: "3 × 50", individualNote: "Privat" }],
    adjustments: [{ id: "athlete", athlete: "Athlet A", volume: "weniger", zone: "", note: "" }],
    actual: { volume: "150", unit: "m", note: "absolviert" },
  } };
  const restored = readWorkspace({ version: 2, rootPlan: saison, activeNodeId: "text", subplans: [
    early, meso, micro, { id: "unit", parentId: "micro", plan: unit }, leaf,
  ] });
  assert.equal(restored.activeNodeId, "unit");
  assert.equal(restored.subplans.length, 4);
  const plan = restored.subplans.find((node) => node.id === "unit")!.plan;
  assert.equal(plan.kind, "Trainingseinheit");
  assert.match(plan.trainingText ?? "", /## Vorhanden[\s\S]*### Hauptteil/);
  assert.match(renderTrainingText(plan.trainingText ?? ""), /A &amp; B/);
  assert.doesNotMatch(plan.trainingText ?? "", /Privat|Athlet A/);
  assert.equal(plan.individualNote, "Privat");
  assert.equal(plan.adjustments?.[0]?.athlete, "Athlet A");
  assert.equal("actual" in plan, false);
  assert.deepEqual(readWorkspace({ version: 3, ...restored }), restored);
});

test("calendar clips cross-year phases and merges duplicate event lines", () => {
  const frame = calendarRange({ start: "2027-12-30", end: "2028-01-04" })!;
  const phase = calendarRange({ start: "2027-12-01", end: "2027-12-31" })!;
  const visible = clipRange(phase, frame)!;
  assert.equal(visible.start, frame.start);
  assert.equal(timelinePosition(visible, frame).width, 2 / 6 * 100);
  assert.deepEqual(rangeScale(frame).map((mark) => mark.key), ["2027-12-01", "2028-01-01"]);
  assert.equal(calendarEvents(["Wettkampf · 2028-01-01", "Wettkampf · 2028-01-01\nTermin offen"], frame).length, 2);
  assert.equal(unitDate({ start: "", end: "2028-01-04" }), frame.end);
});

test("formatted training text renders lists and tables without rendering raw HTML", () => {
  const html = renderTrainingText("## Hauptteil\n\n- **Technik**\n\n| Block | Dauer |\n| --- | --- |\n| A | 15 min |\n\n<script>alert(1)</script>");
  assert.match(html, /<h2>Hauptteil<\/h2>/);
  assert.match(html, /<strong>Technik<\/strong>/);
  assert.match(html, /<table>/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
});

test("marked fixpoints constrain proposals for a season, a macrocycle and a mesocycle", () => {
  const fixtures = [
    { ...saison, kind: "Mehrjahresplanung" as const },
    { ...saison, kind: "Jahresplan" as const },
    { ...saison, kind: "Makrozyklus" as const },
    { ...saison, kind: "Mesoplan" as const },
  ];
  for (const plan of fixtures) {
    const parent = { ...plan, dates: "2027-03-19 – 2027-03-21 · Fixpunkt" };
    const [before, after] = childDrafts(parent, 2, 0, true, { alignWithEvents: true });
    assert.equal(before?.end, "2027-03-21");
    assert.equal(after?.start, "2027-03-22");
    assert.equal(before?.dates, parent.dates);
    assert.equal(after?.dates, "");
  }
});

test("drafts preserve scheduled cycles and can leave fixpoint days free", () => {
  const parent: SeasonPlan = { ...saison, start: "2027-01-01", end: "2027-01-08", dates: "2027-01-05 · Standorttest" };
  const sibling = { ...parent, kind: "Makrozyklus" as const, start: "2027-01-01", end: "2027-01-04" };
  const [before, after] = childDrafts(parent, 2, 1, true, { siblings: [sibling], alignWithEvents: true });
  assert.equal(before?.start, "2027-01-05");
  assert.equal(before?.end, "2027-01-05");
  assert.equal(after?.start, "2027-01-06");
  const micro: SeasonPlan = { ...parent, kind: "Mikrozyklus", dates: "2027-01-02 – 2027-01-07 · Fixpunkt" };
  assert.deepEqual(childDrafts(micro, 2, 0, true, { keepEventDaysFree: true }).map(({ start }) => start), ["2027-01-01", "2027-01-08"]);
  assert.equal(childDrafts({ ...micro, dates: "2027-01-01 – 2027-01-08 · Fixpunkt" }, 1, 0, true, { keepEventDaysFree: true })[0]?.start, "");
});

test("a structured fixpoint takes its date from the fields even when the name contains an ISO date", () => {
  const point = "2027-01-05 · Qualifikation für 2027-12-01";
  assert.equal(eventsForPeriod(point, "2027-01-05", "2027-01-05").length, 1);
  assert.equal(eventsForPeriod(point, "2027-12-01", "2027-12-01").length, 0);
});

test("alignment never divides a protected multi-day fixpoint just to reach the requested quantity", () => {
  const parent = { ...saison, start: "2027-01-01", end: "2027-01-08", dates: "2027-01-01 – 2027-01-08 · Trainingslager" };
  assert.ok(childDrafts(parent, 2, 0, true, { alignWithEvents: true }).every(({ start, end }) => !start && !end));
  assert.ok(childDrafts(parent, 2, 0, true, { alignWithEvents: false }).every(({ start, end }) => start && end));
});

test("the first season draft outlines the season and only prepares two near-term weeks", () => {
  const rootPlan: SeasonPlan = {
    ...saison, start: "2027-01-04", end: "2027-06-27", sessions: "2", trainingDays: [1, 3],
    dates: "2027-01-05 · Hallensperre",
    seasonHighlights: [
      { title: "Frühjahrswettkampf", start: "2027-03-20", end: "" },
      { title: "Saisonhöhepunkt", start: "2027-06-20", end: "" },
    ],
  };
  const draft = draftSeason(rootPlan, dayValue("2027-01-04"), true);
  assert.deepEqual(draft.subplans.filter(({ plan }) => plan.kind === "Makrozyklus").map(({ plan }) => plan.end), [
    "2027-03-28", "2027-06-27",
  ]);
  assert.equal(draft.subplans.filter(({ plan }) => plan.kind === "Mikrozyklus").length, 2);
  assert.deepEqual(draft.subplans.filter(({ plan }) => plan.kind === "Trainingseinheit").map(({ plan }) => plan.start), [
    "2027-01-07", "2027-01-12", "2027-01-14",
  ]);
  assert.ok(draft.subplans.every(({ plan }) => !plan.weeklyVolume || plan.kind !== "Trainingseinheit"));
  const loaded = readWorkspace({ version: 3, ...draft });
  assert.ok(draft.subplans.every(({ id }) => loaded.subplans.some((node) => node.id === id)));
  assert.equal(loaded.subplans.filter(({ plan }) => plan.kind === "Trainingseinheit").length, 3);
});

test("weekly preparation fills missing dates and leaves existing sessions and texts alone", () => {
  const rootPlan = { ...saison, start: "2027-01-04", end: "2027-06-27", sessions: "3" };
  const workspace = draftSeason(rootPlan, dayValue("2027-01-04"), false);
  const week = calendarWeek(dayValue("2027-01-04"));
  const target = planningContext(workspace, week, week.start).target!;
  const proposed = draftWeek(workspace, target, week, "3", [0, 2, 4])!;
  let id = 0;
  const nodes = createWeeklyNodes(proposed, proposed.sessions.slice(0, 1), () => `w-${++id}`);
  const existing = nodes[1]!;
  existing.plan = { ...existing.plan, trainingText: "## Vorhanden" };
  workspace.subplans.push(...nodes);
  const current = planningContext(workspace, week, week.start);
  assert.equal(current.target?.id, nodes[0]?.id);
  const remaining = draftWeek(workspace, current.target!, week, "3", [0, 2, 4])!;
  assert.deepEqual(remaining.sessions.map((session) => session.start), ["2027-01-06", "2027-01-08"]);
  assert.equal(existing.plan.trainingText, "## Vorhanden");
  assert.equal(remaining.micro, null);
});

test("confirmed peaks set the exact competition phases, and routine fixtures do not create macros", () => {
  const parent: SeasonPlan = {
    ...saison, start: "2027-01-04", end: "2027-12-19",
    dates: "2027-02-01 – 2027-02-05 · Hallensperre\n2027-09-18 · Testwettkampf",
    seasonHighlights: [
      { title: "DEM", start: "2027-04-09", end: "2027-04-11" },
      { title: "DMM", start: "2027-11-05", end: "2027-11-07" },
    ],
  };
  const draft = seasonMacroDrafts(parent);
  assert.deepEqual(draft.map((macro) => [macro.start, macro.end, macro.seasonHighlights?.[0]?.title]), [
    ["2027-01-04", "2027-04-18", "DEM"], ["2027-04-19", "2027-07-25", undefined],
    ["2027-07-26", "2027-11-14", "DMM"], ["2027-11-15", "2027-12-19", undefined],
  ]);
  const phases = macroPhaseDrafts(draft[2]!);
  assert.deepEqual(phases.map((phase) => phase.title), ["Einleitung", "Grundlagen 1", "Grundlagen 2", "Grundlagen 3", "Vorbereitung", "Wettkampf", "Übergang"]);
  assert.deepEqual(phases.slice(-3).map((phase) => [phase.start, phase.end]), [
    ["2027-10-04", "2027-10-24"], ["2027-10-25", "2027-11-07"], ["2027-11-08", "2027-11-14"],
  ]);
});

test("unknown dates remain open and overlapping or out-of-season highlights are flagged", () => {
  const unknown = { ...saison, seasonHighlights: [{ title: "DMM", start: "", end: "" }] };
  assert.deepEqual(highlightIssues(unknown), []);
  const [outline] = seasonMacroDrafts(unknown);
  assert.equal(outline?.title, "Saisonaufbau");
  assert.deepEqual([...new Set(macroPhaseDrafts(outline!).map(({ mesoPhase }) => mesoPhase))], ["Einleitung", "Grundlagen"]);
  const conflict = { ...saison, seasonHighlights: [
    { title: "A", start: "2027-03-01", end: "2027-03-03" }, { title: "B", start: "2027-03-03", end: "" },
    { title: "DMM", start: "2027-11-05", end: "2027-11-07" },
  ] };
  assert.equal(highlightIssues(conflict).length, 2);
  assert.deepEqual(seasonMacroDrafts(conflict), []);
});

test("highlights and edited mesophase roles survive a JSON round trip", () => {
  const root = { ...saison, end: "2027-12-19", seasonHighlights: [
    { title: "DMM", start: "2027-11-05", end: "2027-11-07", source: "https://example.com/fixture" },
  ] };
  const draft = draftSeason(root, dayValue("2027-01-04"), false);
  const wettkampf = draft.subplans.find(({ plan }) => plan.mesoPhase === "Wettkampf")!;
  wettkampf.plan.title = "DMM-Wochenende";
  const loaded = readWorkspace(JSON.parse(JSON.stringify(draft)));
  assert.deepEqual(loaded.rootPlan.seasonHighlights, root.seasonHighlights);
  assert.equal(loaded.subplans.find(({ id }) => id === wettkampf.id)?.plan.mesoPhase, "Wettkampf");
});

test("only target competitions shape the season, independently of training availability", () => {
  const rootPlan: SeasonPlan = { ...saison, dates: "", goal: "", seasonHighlights: [
    { title: "Test", start: "2027-01-04", end: "", category: "competition" },
    { title: "Meldeschluss", start: "2027-01-05", end: "", category: "note" },
    { title: "Halle zu", start: "2027-01-06", end: "2027-01-07", category: "closure" },
    { title: "Cup", start: "2027-01-08", end: "2027-01-10", category: "target", blocked: false },
  ] };
  const week = calendarWeek(dayValue("2027-01-04"));
  const workspace = draftSeason(rootPlan, week.start, false);
  assert.deepEqual(workspace.subplans.filter(({ plan }) => plan.mesoPhase === "Wettkampf")
    .map(({ plan }) => [plan.start, plan.end]), [["2027-01-04", "2027-01-10"]]);
  assert.deepEqual(proposeSessions(workspace, week, { ...rootPlan, sessions: "", trainingDays: [0,1,2,3,4] }, week.start)
    .map((plan) => plan.start), ["2027-01-05", "2027-01-08"]);
  assert.deepEqual(readWorkspace({ version: 4, ...workspace }).rootPlan.seasonHighlights, rootPlan.seasonHighlights);
  assert.throws(() => readWorkspace({ ...workspace, rootPlan: { ...rootPlan, seasonHighlights: [{ title: "Test", category: "bad" }] } }));
});

test("a standalone session survives import and can move into a cycle without losing its records", () => {
  const plan: SeasonPlan = { ...emptyPlan, kind: "Trainingseinheit", start: "2027-01-08", end: "2027-01-08", title: "Freitag",
    trainingText: "Text",
    adjustments: [{ id: "a", athlete: "A", volume: "", zone: "", note: "Pause" }] };
  const standalone = readWorkspace({ rootPlan: { ...emptyPlan, title: "A" },
    subplans: [{ id: "session", plan, parentId: "root" }], activeNodeId: "session" });
  const season = draftSeason({ ...standalone.rootPlan, start: "2027-01-04", end: "2027-06-30" }, dayValue(plan.start), false);
  season.subplans.push(...standalone.subplans);
  const target = destinations(season, plan)[0]!;
  const result = placeSessions(season, [{ id: "session", plan, destination: target.id }], () => "micro");
  assert.deepEqual(readWorkspace(result).subplans.filter((node) => node.id === "session"), [{ id: "session", plan, parentId: "micro" }]);
  assert.equal(standalone.subplans[0]?.parentId, "root");
});

test("a split week counts existing training once and places Friday in its own cycle", () => {
  const rootPlan: SeasonPlan = { ...emptyPlan, title: "Team", trainingDays: [0,2,4],
    seasonHighlights: [{ title: "zu", start: "2027-01-06", end: "", category: "closure" }] };
  const week = calendarWeek(dayValue("2027-01-04"));
  const workspace: WorkspaceSnapshot = { rootPlan, activeNodeId: "root", subplans: [
    { id: "first", parentId: "meso", plan: { ...rootPlan, kind: "Mikrozyklus", start: "2027-01-04", end: "2027-01-06" } },
    { id: "second", parentId: "meso", plan: { ...rootPlan, kind: "Mikrozyklus", start: "2027-01-07", end: "2027-01-10" } },
    { id: "mon", parentId: "first", plan: { ...emptyPlan, kind: "Trainingseinheit", start: "2027-01-04", end: "2027-01-04" } },
  ] };
  const sessions = proposeSessions(workspace, week, rootPlan, week.start);
  assert.deepEqual(sessions.map(({ start }) => start), ["2027-01-08"]);
  const plan = sessions[0]!;
  const destination = destinations(workspace, plan)[0]!.id;
  assert.equal(destination, "second");
  const next = placeSessions(workspace, [{ plan, destination }], () => "fri");
  assert.deepEqual(proposeSessions(next, week, rootPlan, week.start), []);
});

test("the second opening week starts on Monday even when the season starts on Sunday", () => {
  const rootPlan: SeasonPlan = { ...emptyPlan, title: "Kurz", start: "2027-01-03", end: "2027-01-06", trainingDays: [0,2] };
  const draft = draftSeason(rootPlan, dayValue(rootPlan.start), true);
  assert.deepEqual(draft.subplans.filter(({ plan }) => plan.kind === "Trainingseinheit").map(({ plan }) => plan.start),
    ["2027-01-04", "2027-01-06"]);
});

test("a dated notice has no effect on a competition cycle or on regular training", () => {
  const rootPlan: SeasonPlan = { ...saison, dates: "", sessions: "", trainingDays: [0],
    seasonHighlights: [{ title: "Cup", start: "2027-05-01", end: "", category: "target" }] };
  const withNotice: SeasonPlan = { ...rootPlan, seasonHighlights: [...rootPlan.seasonHighlights!,
    { title: "Ferien", start: "2027-01-01", end: "2027-01-31", category: "note" }] };
  assert.deepEqual(seasonMacroDrafts(rootPlan), seasonMacroDrafts(withNotice));
  const week = calendarWeek(dayValue("2027-01-11"));
  const workspace = draftSeason(withNotice, week.start, false);
  assert.deepEqual(proposeSessions(workspace, week, withNotice, week.start).map((plan) => plan.start), ["2027-01-11"]);
});

const swimText = `Einschwimmen
200 m locker
4x50 m Technik, P 20s

Hauptteil
8x100 m Kraul, BZ 3, P 30s
4x25 m Sprint, P 60s
Startübungen

Ausschwimmen
200 m locker`;

test("training text calculates each series, a running total and explicit BZ and pauses", () => {
  const { series, total, questions } = checkTrainingText(swimText);
  assert.equal(total, 1500);
  assert.deepEqual(questions, []);
  assert.deepEqual(series.map((row) => row.total), [200, 400, 1200, 1300, 1500]);
  assert.deepEqual(series[2], { line: 6, task: "Kraul", zone: "3", rest: "30s", restNotation: "P 30s",
    count: 8, meters: 100, distance: 800, total: 1200 });
  const html = renderTrainingText(swimText);
  assert.match(html, /<strong>8 × 100 m<\/strong><span>Kraul<\/span><span class="coach-series-intensity">BZ 3<\/span><span class="coach-series-timing">P 30s<\/span><b>800 m/);
  assert.match(html, /Sprint.*Startübungen.*Ausschwimmen.*Strecke · 1\.500 m/s);
});

test("BZ with a hyphen is recognized without treating ranges as a single zone", () => {
  for (const notation of ["BZ-3", "BZ - 3", "bz–3"]) {
    const text = `4x50 m Kraul, ${notation}, P 20s`;
    const { series, total } = checkTrainingText(text);
    assert.equal(total, 200);
    assert.equal(series[0]?.zone, "3");
    assert.equal(series[0]?.task, "Kraul");
    assert.match(renderTrainingText(text), /class="coach-series-intensity">BZ 3<\/span>/);
  }
  const range = checkTrainingText("4x50 m Kraul, BZ-3-4").series[0];
  assert.equal(range?.zone, "");
  assert.match(range!.task, /BZ-3-4/);
});

test("pauses, send-offs and intensity at sentence endings retain their notation", () => {
  const text = "4 × 50 m Kraul locker, P. 15 s.\n3 × 100 m Kraul, BZ-2, @2:00.\n200 m locker, BZ-1.\n4 × 50 m Technik, GA1.";
  const { series, total, questions } = checkTrainingText(text);
  assert.equal(total, 900);
  assert.deepEqual(questions, []);
  assert.equal(series[0]?.rest, "15 s");
  assert.equal(series[0]?.restNotation, "P. 15 s");
  assert.equal(series[0]?.task, "Kraul locker.");
  assert.equal(series[1]?.sendoffNotation, "@2:00");
  assert.equal(series[1]?.rest, "");
  assert.equal(series[1]?.zone, "2");
  assert.equal(series[2]?.zone, "1");
  assert.equal(series[3]?.intensity, "GA1");
  assert.match(renderTrainingText(text), /class="coach-series-timing">P\. 15 s<\/span>/);
  assert.equal(checkTrainingText("4 × 50 m Kraul, @2:00.5").series[0]?.sendoff, undefined);
  assert.equal(checkTrainingText("4 × 50 m, P. 15 s.").series[0]?.task, "");
});

test("main-set control and adjustment stay attached to that series", () => {
  const text = "400 m beliebig, BZ-1\n6 × 100 m Kraul, BZ-2, P. 20 s\n* Kontrolle: 100-m-Zeiten möglichst gleichmäßig\n* Steuerung: Bei Technikverlust Pause verlängern\n200 m beliebig, BZ-1";
  const check = checkTrainingText(text);
  assert.equal(check.total, 1200);
  assert.deepEqual(check.questions, []);
  assert.equal(check.series[1]?.zone, "2");
  assert.equal(check.series[1]?.rest, "20 s");
  assert.deepEqual(check.series[1]?.details?.map(({ text: item }) => item), [
    "Kontrolle: 100-m-Zeiten möglichst gleichmäßig", "Steuerung: Bei Technikverlust Pause verlängern",
  ]);
  assert.equal(check.series[2]?.details, undefined);
  assert.equal(check.series[2]?.zone, "1");
});

test("series notation works with pasted lines, Markdown lists and free notes", () => {
  const text = "## Technik\r\n- 4 × 50m locker\r\n- 4 x 50 Meter, Pause 1 min\r\n\r\n4X50 m **Kraul**\r\nTrainer gibt die nächste Aufgabe vor.";
  const check = checkTrainingText(text);
  assert.deepEqual(check.series.map(({ line }) => line), [2,3,5]);
  assert.equal(check.total, 600);
  assert.equal(check.series[1]?.rest, "1 min");
  assert.match(renderTrainingText(text), /<strong>Kraul<\/strong>/);
  assert.equal(checkTrainingText(text.replace("4X50", "2X50")).total, 500);
});

test("headings, code, comments, tables, totals, reps and times never add meters", () => {
  const text = "## 200 m\n\n> 400 m Beispiel\n\n```\n800 m\n```\n\n| Strecke |\n| --- |\n| 300 m |\n\nP 30s\n3x20 s\n10 min\nKommentar zu 100 m\nSumme: 900 m\n900 m gesamt\nΣ 900 m";
  assert.deepEqual(checkTrainingText(text), { series: [], total: 0, questions: [] });
});

test("uncertain distances are flagged by source line and never counted partially", () => {
  const text = "4x50 locker\n2 × (4 × 25 m)\n100 m + 200 m\n0 × 50m\n50 m locker\n2 x (\n100 m\n200 m\n)\n50m Schluss";
  const check = checkTrainingText(text);
  assert.deepEqual(check.questions.map((entry) => entry.line), [1,2,3,4,6]);
  assert.equal(check.total, 100);
  assert.match(renderTrainingText(text), /100 m \+ 200 m/);
  assert.equal(checkTrainingText("9999999999999999 × 100 m").total, 0);
});

test("generated series tables escape user content and keep the original training source intact", () => {
  const trainingText = "100 m <script>alert(1)</script>, BZ 9\n50m Start";
  const html = renderTrainingText(trainingText);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;.*BZ 9/);
  const loaded = readWorkspace({ rootPlan: saison, subplans: [{ id: "s", parentId: "root",
    plan: { ...emptyPlan, kind: "Trainingseinheit", trainingText } }] });
  assert.equal(loaded.subplans[0]?.plan.trainingText, trainingText);
});

test("explicit nested products count while unconfirmed parenthesis groups stay open", () => {
  const check = checkTrainingText("2x4x50 m\n2 x (\n\n100 m\n50 m\n)\n200 m locker");
  assert.equal(check.total, 600);
  assert.deepEqual(check.questions.map(({ line }) => line), [2]);
});

test("approved interpretations count exactly once and only for the matching passage", () => {
  const source = "2x(4x50 m Technik + 100 m locker)";
  const text = "200 m locker\n" + source;
  const terms = [{ rounds: 2, count: 4, meters: 50 }, { rounds: 2, count: 1, meters: 100 }];
  const reading = { source, terms, origin: "ai" as const };
  assert.equal(checkTrainingText(text).total, 200);
  assert.equal(withReadings(checkTrainingText(text), [reading, reading]).total, 800);
  assert.equal(withReadings(checkTrainingText(text.replace("50 m", "75 m")), [reading]).total, 200);
  const unit: SeasonPlan = { ...emptyPlan, kind: "Trainingseinheit", trainingText: text, seriesHints: [reading] };
  const saved = readWorkspace({ rootPlan: saison, subplans: [{ id: "unit", parentId: "root", plan: unit }] });
  assert.match(renderTrainingText(text, saved.subplans[0]!.plan.seriesHints), /Strecke · 800 m/);
});

test("assistant transfer preserves confirmed interpretations only for unchanged passages", () => {
  const source = "2x(4x50 m Technik + 100 m locker)";
  const reading = { source, terms: [{ rounds: 2, count: 4, meters: 50 }, { rounds: 2, count: 1, meters: 100 }], origin: "local" as const };
  const suggestion = "200 m locker\n" + source + "\n100 m ausschwimmen";
  const check = checkTrainingText(suggestion);
  const retained = matchingReadings(check, [reading]);
  assert.deepEqual(retained, [reading]);
  assert.equal(withReadings(check, retained).total, 900);
  const changed = checkTrainingText(suggestion.replace("50 m Technik", "75 m Technik"));
  assert.deepEqual(matchingReadings(changed, retained), []);
  assert.equal(withReadings(changed, matchingReadings(changed, retained)).total, 300);
  assert.equal(changed.questions.length, 1);
});

test("assistant review detects unresolved rounds and stated totals without counting optional distances", () => {
  const text = "300 m locker\n\n3 Runden:\n- 100 m K gleichmäßig\n- 50 m K zügig\n\n4 × 50 m locker, anschließend 4 × 25 m locker\n\noptional 100 m\n\n**Schwimmumfang: 1.750 m**";
  const review = reviewAssistantDraft(text);
  assert.equal(review.check.total, 300);
  assert.equal(review.repairable.length, 2);
  assert.equal(review.check.questions.length, 3);
  assert.deepEqual(review.statedTotals, [1750]);
  assert.equal(review.comparableTotal, undefined);
  assert(!review.repairable.some(({ source }) => source.includes("optional")));
});

test("an explicitly unspecified distance remains open instead of producing a complete total", () => {
  const check = checkTrainingText("300 m locker\nPuppestaffel – Strecke offen\n4 × 50 m Kraul");
  assert.equal(check.total, 500);
  assert.deepEqual(check.questions.map(({ reason, localOnly }) => [reason, localOnly]), [["Strecke nicht angegeben", true]]);
  assert.match(renderTrainingText("300 m locker\nPuppestaffel – Strecke offen\n4 × 50 m Kraul"), /Zwischensumme · 500 m/);
});

test("assistant notation retry keeps open choices and rejects a different known total", () => {
  const original = "200 m locker\n\n2 Runden:\n- 100 m K\n- 50 m locker\n\noptional 100 m";
  const safe = "200 m locker\n\n100 m K\n50 m locker\n100 m K\n50 m locker\n\noptional 100 m";
  assert(acceptAssistantRewrite(original, safe));
  assert(!acceptAssistantRewrite(original, safe.replace("optional 100 m", "100 m")));
  assert(!acceptAssistantRewrite(original, safe.replace("100 m K", "200 m K")));
  assert(!acceptAssistantRewrite(original, "200 m locker\n2 x 100 m K\n2 x 50 m locker\n\noptional 100 m"));
  assert(!acceptAssistantRewrite(original, original));
  assert(!acceptAssistantRewrite(original, safe, [], ["2 Runden:\n100 m K\n50 m locker"]));
  const reading = { source: "2 Runden:\n100 m K\n50 m locker", terms: [{ rounds: 2, count: 1, meters: 100 }, { rounds: 2, count: 1, meters: 50 }], origin: "local" as const };
  assert(!acceptAssistantRewrite(original, safe, [reading]));
});

test("assistant retry protects pre-existing open Markdown list passages", () => {
  const existing = "2 Runden:\n- 100 m K\n- 50 m locker";
  const next = existing + "\n\n4 × 50 m locker, anschließend 4 × 25 m locker";
  const issues = newAssistantIssues(next, existing);
  assert.equal(issues.repairable.length, 1);
  assert.equal(issues.protectedSources.length, 1);
  assert.match(issues.protectedSources[0]!, /^2 Runden:/);
  assert.equal(newAssistantIssues(existing, existing).repairable.length, 0);
  assert(acceptAssistantRewrite(next, existing + "\n\n4 × 50 m locker\n4 × 25 m locker", [], issues.protectedSources));
  assert(!acceptAssistantRewrite(next, "100 m K\n50 m locker\n100 m K\n50 m locker\n\n4 × 50 m locker\n4 × 25 m locker", [], issues.protectedSources));
});

test("assistant notation retry retains existing BZ, timing and control details", () => {
  const main = "6 × 100 m Kraul, BZ-2, P. 20 s\n* Kontrolle: 100-m-Zeiten gleichmäßig\n* Steuerung: Bei Technikverlust Pause verlängern";
  const ambiguous = "4 × 50 m locker, anschließend 4 × 25 m locker";
  const original = main + "\n\n" + ambiguous;
  const revised = main + "\n\n4 × 50 m locker\n4 × 25 m locker";
  assert(acceptAssistantRewrite(original, revised));
  assert(!acceptAssistantRewrite(original, revised.replace("BZ-2", "BZ-3")));
  assert(!acceptAssistantRewrite(original, revised.replace("P. 20 s", "@2:00")));
  assert(!acceptAssistantRewrite(original, revised.replace("100-m-Zeiten gleichmäßig", "zügig schwimmen")));
});

test("incomplete input, simple shorthand and invented model distances stay local", () => {
  for (const value of ["2x(50 m + 100 m", "100 m + 4", "100 m +", "100 m + 50 m P 20", "4x50", "2x4x50 m"]) {
    assert.equal(canAsk(value), false, value);
  }
  assert.equal(canAsk("100 m + 50 m Mix"), true);
  assert.equal(checkTrainingText("2x4x50 m").total, 400);
  assert.equal(validModelTerms("4x50 m P 20s", [{ rounds: 1, count: 4, meters: 20 }]), false);
  assert.equal(validModelTerms("4x50 m", [{ rounds: 1, count: 5, meters: 50 }]), false);
});

test("live preview targets original lines and escapes tasks", () => {
  const html = renderTrainingText("## Technik\n4x50 m <script>", [], { lineOffset: 3, live: true });
  assert.match(html, /data-line="5"/);
  assert.match(html, /200 m/);
  assert.doesNotMatch(html, /<script>/);
});

test("macro suggestions protect highlight days and start the next cycle on Monday", () => {
  const frame = { start: dayValue("2027-01-01"), end: dayValue("2027-12-31") };
  const cycles = proposeMacros(frame, [
    { title: "Ferien", start: "2027-02-01", end: "2027-02-15", category: "note" },
    { title: "Test", start: "2027-04-04", end: "", category: "competition" },
    { title: "DEM", start: "2027-06-05", end: "2027-06-07", category: "target" },
  ]);
  assert.deepEqual(cycles.map(({ start, end }) => [start, end]), [
    [frame.start, dayValue("2027-06-13")], [dayValue("2027-06-14"), frame.end],
  ]);
});

test("dragging macro edges shares boundaries, preserves gaps until reached and clamps to one day", () => {
  const frame = { start: 1, end: 100 };
  const cycles = [{ id: "a", title: "A", start: 1, end: 30 }, { id: "b", title: "B", start: 31, end: 60 },
    { id: "c", title: "C", start: 80, end: 100 }];
  const moved = moveMacro(cycles, frame, 1, "move", 6);
  assert.deepEqual(moved.map(({ start, end }) => [start, end]), [[1, 36], [37, 66], [80, 100]]);
  const pushed = moveMacro(moved, frame, 1, "end", 100);
  assert.deepEqual(pushed.map(({ start, end }) => [start, end]), [[1, 36], [37, 99], [100, 100]]);
  assert.deepEqual(macroGaps(frame, moved.filter(({ id }) => id !== "b")), [{ start: 37, end: 79 }]);
});

test("legacy sport and macro training settings are removed from saved plans", () => {
  const legacy = { ...saison, sport: "Schwimmen" };
  const macro = { ...legacy, kind: "Makrozyklus", loadZone: 2, trainingDays: [1], loadGuidance: "Alt", microcycleDays: 8 };
  const snapshot = readWorkspace({ rootPlan: legacy, subplans: [{ id: "macro", parentId: "root", plan: macro }] });
  const saved = JSON.parse(serializeWorkspace(snapshot));
  assert.equal(saved.rootPlan.sport, undefined);
  assert.equal(saved.rootPlan.weeklyVolume, legacy.weeklyVolume);
  for (const field of ["sport", "loadZone", "loadGuidance", "trainingDays", "microcycleDays", "weeklyVolume", "volumeUnit", "sessions"]) {
    assert.equal(Object.hasOwn(saved.subplans[0].plan, field), false, field);
  }
  assert.equal(saved.subplans[0].plan.goal, macro.goal);
});

test("the competition cycle includes the configured taper and recovery stays within the macrocycle", () => {
  const parent: SeasonPlan = {
    ...saison, kind: "Makrozyklus", start: "2027-03-01", end: "2027-05-30",
    seasonHighlights: [{ title: "Highlight", start: "2027-05-07", end: "2027-05-09" }],
  };
  for (const preparation of [7, 14, 21]) {
    const phases = macroPhaseDrafts(parent, { preparation, transition: 7 });
    const racing = phases.find(({ mesoPhase }) => mesoPhase === "Wettkampf")!;
    const recovery = phases.find(({ mesoPhase }) => mesoPhase === "Übergang")!;
    assert.equal(dayValue(racing.start), dayValue("2027-05-10") - preparation);
    assert.equal(racing.end, "2027-05-09");
    assert.deepEqual([recovery.start, recovery.end], ["2027-05-10", "2027-05-16"]);
    assert.equal(phases.at(-1)?.title, "Wiedereinstieg");
  }
  assert.equal(macroPhaseDrafts({ ...parent, end: "2027-05-09" }).some((phase) => phase.mesoPhase === "Übergang"), false);
});

test("the cycle timeline snaps dragging to weeks and uses ISO week numbers across New Year", () => {
  const start = dayValue("2026-12-28");
  const frame = { start, end: start + 35 };
  const cycles = [{ start, end: start + 13, id: "first", title: "A" },
    { start: start + 14, end: frame.end, id: "second", title: "B" }];
  assert.deepEqual(timelineWeeks({ start: start + 3, end: start + 14 }).map(({ number }) => number), [53, 1, 2]);
  assert.equal(moveMacroByWeek(cycles, frame, 0, "end", 3), cycles);
  const resized = moveMacroByWeek(cycles, frame, 0, "end", 5);
  assert.equal(resized[0]?.end, start + 20);
  assert.equal(resized[1]?.start, start + 21);
  const moved = moveMacroByWeek(resized, frame, 1, "move", -8);
  assert.equal(moved[1]?.start, start + 14);
});

test("season week inputs use ISO years and existing seasons extend adjoining macrocycles", () => {
  assert.equal(weekInputDate("2026-W53", false), "2026-12-28");
  assert.equal(weekInputDate("2026-W53", true), "2027-01-03");
  assert.equal(weekInputDate("2027-W53", false), "");
  assert.equal(weekInputValue("2027-01-01"), "2026-W53");
  const season = { ...saison, start: "2027-01-01", end: "2027-12-31" };
  const existing = { ...season, kind: "Makrozyklus" };
  const result = readWorkspace({ rootPlan: season, subplans: [{ id: "macro", parentId: "root", plan: existing }] });
  assert.equal(result.rootPlan.start, "2026-12-28");
  assert.equal(result.rootPlan.end, "2028-01-02");
  assert.equal(result.subplans[0]?.plan.start, result.rootPlan.start);
  assert.equal(result.subplans[0]?.plan.end, result.rootPlan.end);
});

test("eight weeks of foundations are split into two Monday-to-Sunday mesocycles", () => {
  const parent: SeasonPlan = { ...saison, kind: "Makrozyklus", start: "2027-01-04", end: "2027-03-07" };
  const phases = macroPhaseDrafts(parent);
  assert.deepEqual(phases.filter(({ mesoPhase }) => mesoPhase === "Grundlagen").map(({ start, end }) => [start, end]), [
    ["2027-01-11", "2027-02-07"],
    ["2027-02-08", "2027-03-07"],
  ]);
});

test("mesocycles fill calendar weeks around existing plans without adding training sessions", () => {
  const meso: PlanNode = { id: "meso", parentId: "macro", plan: { ...emptyPlan, kind: "Mesoplan", start: "2027-01-05", end: "2027-01-24" } };
  const existing: PlanNode = { id: "micro", parentId: "meso", plan: { ...emptyPlan, kind: "Mikrozyklus", start: "2027-01-11", end: "2027-01-17" } };
  const training: PlanNode = { id: "unit", parentId: "micro", plan: { ...emptyPlan, kind: "Trainingseinheit", start: "2027-01-12", end: "2027-01-12", trainingText: "200 m locker" } };
  const workspace = ensureMesoWeeks({ rootPlan: saison, subplans: [meso, existing, training], activeNodeId: meso.id });
  const weeks = workspace.subplans.filter(({ plan }) => plan.kind === "Mikrozyklus").sort((a, b) => a.plan.start.localeCompare(b.plan.start));
  assert.deepEqual(weeks.map(({ plan }) => [plan.start, plan.end]), [
    ["2027-01-05", "2027-01-10"], ["2027-01-11", "2027-01-17"], ["2027-01-18", "2027-01-24"],
  ]);
  assert.equal(weeks[1], existing);
  assert.deepEqual(workspace.subplans.filter(({ plan }) => plan.kind === "Trainingseinheit"), [training]);
  assert.deepEqual(ensureMesoWeeks(workspace), workspace);
});

test("weekly settings inherit from the nearest plan or use weekdays from the previous week", () => {
  const macro: PlanNode = { id: "macro", parentId: "root", plan: { ...emptyPlan, kind: "Makrozyklus" } };
  const meso: PlanNode = { id: "meso", parentId: macro.id, plan: { ...emptyPlan, kind: "Mesoplan" } };
  const micro: PlanNode = { id: "micro", parentId: meso.id, plan: { ...emptyPlan, kind: "Mikrozyklus" } };
  const session: PlanNode = { id: "training", parentId: "root", plan: { ...emptyPlan, kind: "Trainingseinheit", start: "2027-01-06" } };
  const week = calendarWeek(dayValue("2027-01-11"));
  const workspace = { rootPlan: { ...emptyPlan, title: "Test" }, subplans: [macro, meso, micro, session], activeNodeId: micro.id };
  assert.deepEqual(weekSchedule(workspace, micro.plan, week), { days: [2], frequency: "" });
  assert.deepEqual(weekSchedule({ ...workspace, rootPlan: { ...workspace.rootPlan, trainingDays: [0, 3] } }, micro.plan, week), { days: [0, 3], frequency: "" });
  assert.deepEqual(weekSchedule({ ...workspace, subplans: [macro, { ...meso, plan: { ...meso.plan, sessions: "3" } }, micro, session] }, micro.plan, week), { days: [], frequency: "3" });
});

test("weekly entries retain free-form activity, timing and their training when moved", () => {
  const workspace: WorkspaceSnapshot = { rootPlan: saison, subplans: [], activeNodeId: "root" };
  const entry = saveCalendarSession(workspace, "2027-01-05", { activity: "Kader", minute: 1020, duration: 90 }, "")!;
  const original = entry.subplans[0]!;
  assert.equal(original.plan.title, "Kader");
  const moved = saveCalendarSession(entry, "2027-01-06", { activity: "Kader", minute: 1080, duration: 75 }, original.plan.title,
    { ...original, plan: { ...original.plan, trainingText: "400 m locker" } })!;
  const restored = readWorkspace(JSON.parse(serializeWorkspace(moved))).subplans[0]!;
  assert.equal(restored.id, original.id);
  assert.equal(restored.plan.start, "2027-01-06");
  assert.equal(restored.plan.trainingText, "400 m locker");
  assert.deepEqual(restored.plan.slot, { activity: "Kader", minute: 1080, duration: 75 });
});

test("plan weeks inherit unless replaced and materialize once in the chosen branch", () => {
  const pattern = [{ weekday: 0, slot: { activity: "Wasser", minute: 1020, duration: 90 } }];
  const season = { ...saison, planWeek: pattern };
  const macro: PlanNode = { id: "macro", parentId: "root", plan: { ...emptyPlan, kind: "Makrozyklus", start: "2027-01-04", end: "2027-01-31" } };
  const meso: PlanNode = { id: "meso", parentId: macro.id, plan: { ...emptyPlan, kind: "Mesoplan", start: "2027-01-04", end: "2027-01-17" } };
  const workspace = ensureMesoWeeks({ rootPlan: season, subplans: [macro, meso], activeNodeId: meso.id });
  const firstWeek = workspace.subplans.find(({ parentId }) => parentId === meso.id)!;
  assert.equal(planWeekSource(workspace, firstWeek.id)?.id, "root");

  const override = updatePlanWeek(meso.plan, []);
  const paused = { ...workspace, subplans: workspace.subplans.map((node) => node.id === meso.id ? { ...node, plan: override } : node) };
  assert.deepEqual(planWeekSource(paused, firstWeek.id)?.entries, []);
  assert.equal(inheritedPlanWeek(paused, meso.id)?.id, "root");
  assert.equal(updatePlanWeek(override, undefined).planWeek, undefined);

  const started = applyPlanWeek(workspace, firstWeek.plan, firstWeek.id, dayValue("2027-01-04"));
  const units = started.subplans.filter(({ plan }) => plan.kind === "Trainingseinheit");
  assert.equal(units.length, 1);
  assert.equal(units[0]?.parentId, firstWeek.id);
  assert.deepEqual(units[0]?.plan.slot, pattern[0]?.slot);
  assert.deepEqual(applyPlanWeek(started, firstWeek.plan, firstWeek.id, dayValue("2027-01-04")), started);
  assert.deepEqual(readWorkspace(JSON.parse(serializeWorkspace(started))).rootPlan.planWeek, pattern);
});

test("a macrocycle can hold calendar entries before its mesocycles exist", () => {
  const scope: SeasonPlan = { ...emptyPlan, kind: "Makrozyklus", start: "2027-01-04", end: "2027-01-10",
    planWeek: [{ weekday: 3, slot: { activity: "Athletik" } }] };
  const workspace: WorkspaceSnapshot = { rootPlan: saison, subplans: [{ id: "macro", parentId: "root", plan: scope }], activeNodeId: "macro" };
  const result = applyPlanWeek(workspace, scope, "macro", dayValue("2027-01-04"));
  assert.equal(readWorkspace(JSON.parse(serializeWorkspace(result))).subplans[1]?.parentId, "macro");
});

test("weekly plan PDF notation counts half lanes and reads pause and send-off separately", () => {
  const text = [
    "2x50m bel. Einschwimmen",
    "8x12,5m Rakete Abstoßen/Gleiten,",
    "      Rückenkraul bis zur Mitte",
    "2x25m Rücken ohne Arme",
    "4x12,5m ohne Brille",
    "2x25m Beine mit Brett",
    "2x25m beliebig schwimmen",
    "50m beliebig",
    "",
    "550m",
  ].join("\n");
  const check = checkTrainingText(text);
  // The recorded reference in the PDF is 550 m. The listed series add up to 450 m.
  assert.equal(check.total, 450);
  assert.match(check.questions[0]?.reason ?? "", /Mögliche Gesamtsumme/);
  const breakDown = checkTrainingText("4x50m: 25m TÜ + 25m Kraul, P. 20’’\n6x25m K Sprint, @70’’\n\n350m");
  assert.equal(breakDown.total, 350);
  assert.deepEqual(breakDown.questions, []);
  assert.equal(breakDown.series[0]?.rest, "20’’");
  assert.equal(breakDown.series[1]?.sendoff, "70’’");
  assert.match(renderTrainingText("3 x 12,5m Rückenkraul"), /37,5 m/);
  assert.equal(checkTrainingText("200m locker\n200m").total, 400);
  assert.equal(checkTrainingText("200m locker\n                             350m").total, 200);
});

test("weekly plan PDF pyramids and explicit repeat counts contribute once", () => {
  const text = "25,50,100,50,25m: Pyramide, 20’’ P\n2x6x25m: 4x K, 2x B, @70’’, 2’ Serienpause";
  const check = checkTrainingText(text);
  assert.equal(check.total, 550);
  assert.equal(check.series[0]?.expression, "25 + 50 + 100 + 50 + 25 m");
  assert.equal(check.series[1]?.expression, "2 × 6 × 25 m");
  assert.equal(check.series[0]?.rest, "20’’");
  const activeRest = checkTrainingText("3x3x50m: K, B, K Sprint, @2:20\n      Min, Serienpause: 50m\n      locker bel.\n100m Ausschwimmen");
  assert.equal(activeRest.total, 100);
  assert.equal(activeRest.questions[0]?.end, 3);
  assert.match(activeRest.questions[0]?.reason ?? "", /Aktive Serienpause/);
});

test("station and repeated block proposals explain the calculation before counting", () => {
  const text = "4 Stationen, jeweils 3x12,5m:";
  const [stations] = checkTrainingText(text).questions;
  const terms = localSeriesTerms(stations!.source);
  assert.deepEqual(terms, [{ rounds: 3, count: 4, meters: 12.5 }]);
  assert.equal(withReadings(checkTrainingText(text), [{ source: text, terms: terms!, origin: "local" }]).total, 150);

  const repeated = "150m bel. Einschwimmen\n\n3x folgendes\n\n2x25m lange Arme, @70’’\n2x25m Flossen, @70’’\n200m 12,5m D, 12,5m K, 25m B,\n      12,5m DBe, 12,5m KBe, 25m BBe\n      100m K, locker";
  const raw = checkTrainingText(repeated);
  assert.equal(raw.total, 150);
  const source = raw.questions[0]!.source;
  assert.equal(withReadings(raw, [{ source, terms: localSeriesTerms(source)!, origin: "local" }]).total, 1050);
});

test("public workout notation preserves distances, instructions and uncertainty", () => {
  // Short, adapted examples and sources: docs/coach/INTERPRETER-QUELLEN.md.
  const examples = [
    { text: "4 × 50 m: 15 m Sprint + 25 m locker + 10 m Sprint, S", total: 200, task: "15 m Sprint + 25 m locker + 10 m Sprint, S" },
    { text: "3 x 100 m: 50 m Beine mit Kurzflossen + 50 m ganze Lage (Option: Schnorchel), GA1", total: 300, task: "50 m Beine mit Kurzflossen + 50 m ganze Lage (Option: Schnorchel)" },
    { text: "4*50m. 12 m Sprint + 38 m locker, P. 30 s", total: 200, task: "12 m Sprint + 38 m locker" },
    { text: "4 × 150 m auf 2:10, zügig", total: 600, task: "zügig" },
  ];
  for (const { text, total, task } of examples) {
    const result = checkTrainingText(text);
    assert.equal(result.total, total, text);
    assert.deepEqual(result.questions, [], text);
    assert.equal(result.series[0]?.task, task, text);
  }
  assert.equal(checkTrainingText(examples[2]!.text).series[0]?.rest, "30 s");
  assert.equal(checkTrainingText(examples[3]!.text).series[0]?.rest, "");
  for (const text of ["optional 200 m locker", "200 m locker optional", "100–200 m locker", "100 m - 200 m locker"]) {
    const result = checkTrainingText(text);
    assert.equal(result.total, 0, text);
    assert.equal(result.questions.length, 1, text);
  }
  const combined = checkTrainingText("200 m locker\n4*50m. 12 m Sprint + 38 m locker\noptional 100 m locker\n200 m ausschwimmen");
  assert.equal(combined.total, 600);
  assert.equal(combined.questions.length, 1);
});

test("warm-up remains in the total for a complete training plan", () => {
  const text = `300m Einschwimmen

6x25m 12,5m KBe, 12,5m K

2x150m KAr mit Pullbuoy, weiß, P. 20’’

6x25m: Puppe Staffel (Ring statt Puppe, 2 mit schwacher Hand)

200m beliebig locker

4x25m: Puppe Staffel (2 mit schwacher Hand)

6x25m: Kraul, jeweils 12,5m Sprint, 12,5m locker, @80’’

100m Ausschwimmen`;
  const check = checkTrainingText(text);
  assert.deepEqual(check.questions, []);
  assert.deepEqual(check.series.map(({ distance }) => distance), [300, 150, 300, 150, 200, 100, 150, 100]);
  assert.equal(check.total, 1450);
  assert.match(renderTrainingText(text), /Strecke · 1\.450 m/);
});

test("a series following a list appears as its own live row without a blank line", () => {
  const text = `150m beliebig Einschwimmen
4x37,5m: Startsprung, 12,5m K, 12,5m B, 12,5m RK
4x25m Gurtretterstaffel

3x6x25m: jeweils 12,5m Sprint, 12,5m locker, @80’’
* 6x Kraul
* je 2x D, B, RK
* 6x Kraul
50m Ausschwimmen`;
  const check = checkTrainingText(text);
  assert.equal(check.total, 900);
  assert.deepEqual(check.questions, []);
  const html = renderTrainingText(text, [], { lineOffset: 0, live: true });
  assert.match(html, /data-line="1"[^]*?<b>150 m<\/b>/);
  assert.match(html, /<\/ul>[^]*?data-line="9"[^]*?Ausschwimmen[^]*?<b>50 m<\/b>/);
  assert.equal((html.match(/Ausschwimmen/g) ?? []).length, 1);
  assert.match(renderTrainingText(text), /<\/ul>[^]*?<strong>50 m<\/strong><span>Ausschwimmen<\/span>/);
});

test("send-offs, rest and intensity are distinct in preview and output", () => {
  const text = "3x6x25m Kraul, weiß, P. 20’’ , @80’’\n4x100m Kraul, GA1, auf 2:00";
  const check = checkTrainingText(text);
  assert.equal(check.total, 850);
  assert.equal(check.series[0]?.rest, "20’’");
  assert.equal(check.series[0]?.sendoff, "80’’");
  assert.equal(check.series[0]?.intensity, "weiß");
  assert.equal(check.series[1]?.intensity, "GA1");
  assert.equal(check.series[1]?.sendoff, "2:00");
  assert.equal(check.series[1]?.rest, "");
  for (const html of [renderTrainingText(text), renderTrainingText(text, [], { lineOffset: 0, live: true })]) {
    assert.match(html, /class="coach-series-intensity">weiß<\/span><span class="coach-series-timing">P\. 20’’ · @80’’/);
    assert.match(html, /class="coach-series-intensity">GA1<\/span><span class="coach-series-timing">auf 2:00/);
    assert.match(html, /<b>450 m<\/b>/);
  }
  assert.equal(checkTrainingText("100 m mit weißem Brett").series[0]?.intensity, undefined);
});

test("training type and volume mode survive storage and protect manual gym values", () => {
  const gym: SeasonPlan = { ...emptyPlan, kind: "Trainingseinheit", title: "Gym", trainingType: "strength", volumeMode: "manual",
    weeklyVolume: "45", volumeUnit: "min", trainingText: "3 × 10 Kniebeugen, 40 kg" };
  const stored = readWorkspace({ rootPlan: emptyPlan, subplans: [{ id: "gym", parentId: "root", plan: gym }] }).subplans[0]!.plan;
  assert.equal(stored.trainingType, "strength");
  assert.equal(stored.volumeMode, "manual");
  assert.equal(automaticSessionVolume(stored), false);
  assert.equal(saveSessionText(stored, gym.trainingText!, [], 1200).weeklyVolume, "45");
  assert.doesNotMatch(renderPlainTrainingText("3 × 10 m Tragen"), /coach-series|Strecke ·/);
  const legacy: SeasonPlan = { ...emptyPlan, kind: "Trainingseinheit", weeklyVolume: "600", volumeUnit: "m" };
  assert.equal(automaticSessionVolume(legacy), false);
  assert.equal(saveSessionText(legacy, "100 m locker", [], 100).weeklyVolume, "600");
  const swim = { ...legacy, volumeMode: "automatic" as const };
  assert.equal(saveSessionText(swim, "100 m locker", [], 100).weeklyVolume, "100");
  assert.equal(saveSessionText(swim, "4x50", [], undefined).weeklyVolume, "");
});

test("tree plan indicator and weekday dates reflect saved training contents", () => {
  const unit: SeasonPlan = { ...emptyPlan, kind: "Trainingseinheit", title: "Technik", start: "2027-01-04", end: "2027-01-04" };
  assert.equal(hasTrainingPlan(unit), false);
  assert.equal(hasTrainingPlan({ ...unit, trainingText: " \n" }), false);
  assert.equal(hasTrainingPlan({ ...unit, trainingText: "200 m locker" }), true);
  assert.equal(hasTrainingPlan({ ...unit, kind: "Mikrozyklus", trainingText: "200 m locker" }), false);
  assert.equal(dateLabel(unit.start), "Mo., 04.01.2027");
  assert.equal(shortDateLabel(unit.start), "Mo., 04.01.");
  assert.equal(dateLabel("2027-02-31"), "");
});

test("the default print view follows the selected unit, microcycle or timeline", () => {
  const unit: SeasonPlan = { ...emptyPlan, kind: "Trainingseinheit", title: "Einheit" };
  const year: SeasonPlan = { ...emptyPlan, kind: "Jahresplan", title: "Saison" };
  const micro: SeasonPlan = { ...emptyPlan, kind: "Mikrozyklus", title: "Woche" };
  assert.equal(defaultPrintView(unit), "plan");
  assert.equal(defaultPrintView(year), "timeline");
  assert.equal(defaultPrintView(micro), "week");
});

test("legacy load settings remain in saved plans without becoming training text", () => {
  const legacy: SeasonPlan = { ...emptyPlan, kind: "Trainingseinheit", title: "Einheit", loadZone: 3, loadGuidance: "Alt" };
  const saved = readWorkspace({ rootPlan: emptyPlan, subplans: [{ id: "unit", parentId: "root", plan: legacy }] }).subplans[0]!.plan;
  assert.equal(saved.loadZone, 3);
  assert.equal(saved.loadGuidance, "Alt");
  const block = { title: "Technik", dates: "", focus: "Kraul", detail: "", individualNote: "", loadZone: 2 };
  assert.doesNotMatch(blocksToMarkdown([block]), /BZ|Belastung/);
  assert.equal(checkTrainingText("4x50 m Kraul, BZ 3").series[0]?.zone, "3");
});

test("unit types persist through calendar creation and plan-week transfer", () => {
  const workspace: WorkspaceSnapshot = { rootPlan: { ...emptyPlan, title: "Saison", planWeek: [
    { weekday: 0, slot: { activity: "Sporthalle", trainingType: "strength", minute: 1020, duration: 60 } },
    { weekday: 0, slot: { activity: "Sporthalle", trainingType: "other", minute: 1020, duration: 60 } },
  ] }, subplans: [], activeNodeId: "root" };
  const materialized = applyPlanWeek(workspace, workspace.rootPlan, "root", dayValue("2027-01-04"));
  const units = materialized.subplans.map(({ plan }) => plan);
  assert.deepEqual(units.map(trainingTypeOf), ["strength", "other"]);
  const restored = readWorkspace(JSON.parse(serializeWorkspace(materialized)));
  assert.deepEqual(restored.rootPlan.planWeek?.map(({ slot }) => slot.trainingType), ["strength", "other"]);
  assert.deepEqual(restored.subplans.map(({ plan }) => trainingTypeOf(plan)), ["strength", "other"]);
  assert.equal(applyPlanWeek(restored, restored.rootPlan, "root", dayValue("2027-01-04")).subplans.length, 2);
  assert.equal(slotTrainingType({ activity: "Gym" }), "strength");
  assert.equal(slotTrainingType({ activity: "Wasser" }), "swim");
  assert.equal(slotTrainingType({ activity: "Kader" }), "other");
  assert.equal(trainingTypeOf({ trainingType: "swim", slot: { activity: "Gym" } }), "swim");
});

test("edited automatic week metadata is preserved when the parent range changes", () => {
  const meso: PlanNode = { id: "meso", parentId: "macro", plan: { ...emptyPlan, kind: "Mesoplan", title: "Phase", start: "2027-01-04", end: "2027-01-17" } };
  const macro: PlanNode = { id: "macro", parentId: "root", plan: { ...emptyPlan, kind: "Makrozyklus", title: "Makro", start: "2027-01-04", end: "2027-01-31" } };
  const workspace = ensureMesoWeeks({ rootPlan: { ...emptyPlan, title: "Saison", start: "2027-01-04", end: "2027-01-31" }, subplans: [macro, meso], activeNodeId: "meso" });
  const original = workspace.subplans.find((node) => node.parentId === "meso")!;
  assert.equal(isEmptyAutomaticWeek(original, new Set()), true);
  const edited = { ...original, plan: { ...original.plan, title: "Technikwoche", customizedWeek: true } };
  const adjusted = ensureMesoWeeks({ ...workspace, subplans: workspace.subplans.map((node) => node.id === original.id ? edited : node.id === "meso" ? { ...node, plan: { ...node.plan, start: "2027-01-11" } } : node) });
  const restored = readWorkspace(JSON.parse(serializeWorkspace(adjusted)));
  assert.equal(restored.subplans.find((node) => node.id === edited.id)?.plan.title, "Technikwoche");
  assert.equal(restored.subplans.find((node) => node.id === edited.id)?.plan.customizedWeek, true);
});

test("adjacent description lists belong to the preceding series without adding distance", () => {
  const text = "200m Einschwimmen\n\n8x50m 25 TÜ, 25 K\n* Abschlag\n* 3er\n* 5er\n* 7er\n\n10x25m K Sprint";
  const check = checkTrainingText(text);
  assert.equal(check.total, 850);
  assert.deepEqual(check.questions, []);
  assert.deepEqual(check.series[1]?.details, [
    { line: 4, text: "Abschlag" }, { line: 5, text: "3er" }, { line: 6, text: "5er" }, { line: 7, text: "7er" },
  ]);
  for (const html of [renderTrainingText(text), renderTrainingText(text, [], { lineOffset: 3, live: true })]) {
    assert.match(html, /class="coach-series-group"[^]*?8 × 50 m[^]*?class="coach-series-details"[^]*?<li>Abschlag<\/li>[^]*?<li>7er<\/li>[^]*?<\/div><\/div>[^]*?10 × 25 m/);
    assert.equal((html.match(/Abschlag/g) ?? []).length, 1);
  }
  assert.match(renderTrainingText(text, [], { lineOffset: 3, live: true }), /data-line="6"/);
});

test("description lists respect structural boundaries and independent series", () => {
  const ordered = checkTrainingText("4 × 100 m Technik\n1. Arme\n2. Beine\n   - locker");
  assert.equal(ordered.total, 400);
  assert.deepEqual(ordered.series[0]?.details?.map(({ text }) => text), ["Arme", "Beine", "locker"]);
  assert.match(renderTrainingText("4 × 100 m Technik\n1. Arme\n2. Beine"), /class="coach-series-details"><ol>/);
  assert.equal(checkTrainingText("4 × 100 m Technik:\n\n- Arme\n- Beine").series[0]?.details?.length, 2);
  assert.match(renderTrainingText("4 × 100 m Technik:\n\n- Arme\n- Beine"), /coach-series-group/);
  for (const input of ["100 m locker\n\n- Notiz", "100 m locker\n## Neues\n- Notiz", "100 m locker\n- 4 × 50 m Technik\n- 200 m locker"]) {
    const result = checkTrainingText(input);
    assert.equal(result.series[0]?.details, undefined, input);
    assert.doesNotMatch(renderTrainingText(input), /coach-series-group/, input);
  }
  assert.equal(checkTrainingText("100 m locker\n- 4 × 50 m Technik\n- 200 m locker").total, 500);
  const unclear = checkTrainingText("100 m locker\n- 4x50 locker");
  assert.equal(unclear.series[0]?.details, undefined);
  assert.equal(unclear.questions.length, 1);
  assert.doesNotMatch(renderTrainingText("100 m locker\n- <script>alert(1)</script>"), /<script>/);
});

test("Enter continues indentation, bullets and numbered lists at the cursor", () => {
  const apply = (source: string, start = source.length, end = start) => {
    const edit = continueMarkdownLine(source, start, end);
    if (!edit) return { text: source.slice(0, start) + "\n" + source.slice(end), cursor: start + 1 };
    return { text: source.slice(0, edit.from) + edit.text + source.slice(edit.to), cursor: edit.cursor };
  };
  assert.deepEqual(apply("   100 m locker"), { text: "   100 m locker\n   ", cursor: 19 });
  assert.equal(apply("   - Technik").text, "   - Technik\n   - ");
  assert.equal(apply("\t* Kraul").text, "\t* Kraul\n\t* ");
  assert.equal(apply("+ Beine").text, "+ Beine\n+ ");
  assert.equal(apply("  09. locker").text, "  09. locker\n  10. ");
  assert.equal(apply("3) Sprint").text, "3) Sprint\n4) ");
  assert.equal(apply("  - ").text, "  ");
  assert.equal(apply("4. ").text, "");
  assert.deepEqual(apply("- Kraul und Rücken", 8, 11), { text: "- Kraul \n-  Rücken", cursor: 11 });
  assert.equal(apply("normaler Text").text, "normaler Text\n");
  assert.equal(apply("   abc", 1).text, " \n   abc");
});
