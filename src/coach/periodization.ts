import { calendarRange } from "./calendar.ts";
import type { DateRange } from "./calendar.ts";
import { clearMacroTrainingFields, isTarget, nearbyMonday, mondayOf, dayValue, emptyPlan, eventsForPeriod, isoDay } from "./planning.ts";
import type { MesoPhase, PhaseWindows, SeasonPlan } from "./planning.ts";

export const defaultWindows: PhaseWindows = { preparation: 14, transition: 7 };

// These windows structure the initial calendar and can be revised in the preview.
const targetCycleLead = 105;
const minimumSeparateBuildUp = 28;
const maxFoundationWeeks = 4;
export function datedHighlights(plan: SeasonPlan) {
  const bounds = calendarRange(plan);
  if (!bounds) return [];
  return (plan.seasonHighlights ?? []).filter(isTarget).flatMap((highlight) => {
    const start = dayValue(highlight.start);
    const end = dayValue(highlight.end || highlight.start);
    return bounds.start <= start && start <= end && end <= bounds.end ? [{ highlight, start, end }] : [];
  }).sort((a, b) => a.start - b.start);
}

export function highlightIssues(plan: SeasonPlan) {
  const issues: string[] = [];
  const dated = datedHighlights(plan);
  for (const [index, highlight] of (plan.seasonHighlights ?? []).entries()) {
    if (!highlight.title.trim()) issues.push(`Termin ${index + 1} braucht einen Namen.`);
    const last = highlight.end || highlight.start;
    if (highlight.start && last < highlight.start) {
      issues.push("Das Terminende liegt vor dem Start.");
    } else if (highlight.start && isTarget(highlight) &&
      ((plan.start && highlight.start < plan.start) || (plan.end && last > plan.end))) {
      issues.push(`${highlight.title || "Saisonhighlight"} muss vollständig innerhalb der Saison liegen.`);
    }
    if (!highlight.start && !isTarget(highlight) && highlight.category !== "competition" && !highlight.end) issues.push("Für diesen Termin fehlt das Datum.");
    if (!highlight.start && highlight.end) issues.push(`Für ${highlight.title || "den Termin"} fehlt der Starttermin.`);
  }
  let end = -Infinity;
  for (const entry of dated) {
    if (entry.start <= end) issues.push(`${entry.highlight.title} überschneidet sich mit einem anderen Saisonhighlight. Wähle einen gemeinsamen oder trenne die Zeiträume.`);
    end = Math.max(end, entry.end);
  }
  return issues;
}

function fromParent(parent: SeasonPlan, kind: "Makrozyklus" | "Mesoplan", title: string, range: DateRange): SeasonPlan {
  const start = isoDay(range.start);
  const end = isoDay(range.end);
  return clearMacroTrainingFields({
    ...emptyPlan, kind, title, start, end, group: parent.group,
    microcycleDays: parent.microcycleDays, sessions: parent.sessions, weeklyVolume: parent.weeklyVolume,
    volumeUnit: parent.volumeUnit, constraints: parent.constraints,
    dates: eventsForPeriod(parent.dates, start, end).map(({ line }) => line).join("\n"),
    ...(parent.trainingDays ? { trainingDays: parent.trainingDays } : {}),
  });
}

export function seasonMacroDrafts(season: SeasonPlan, windows = season.phaseWindows ?? defaultWindows) {
  const bounds = calendarRange(season);
  if (!bounds || highlightIssues(season).length) return [];
  const anchors = datedHighlights(season);
  if (!anchors.length) return [fromParent(season, "Makrozyklus", "Saisonaufbau", bounds)];
  const macros: SeasonPlan[] = [];
  let start = bounds.start;
  for (const [index, { highlight, start: eventStart, end }] of anchors.entries()) {
    const next = anchors[index + 1];
    // Share room between recovery from one target and preparation for the next.
    const transition = next ? Math.min(windows.transition, Math.floor((next.start - end - 1) / 2)) : windows.transition;
    const tail = bounds.end - end;
    const nominalFinish = next
      ? end + transition
      : tail <= transition + 7 ? bounds.end : end + Math.min(tail, transition);
    const finish = nominalFinish === bounds.end ? bounds.end :
      nearbyMonday(nominalFinish + 1, end + 1, next?.start ?? bounds.end) - 1;
    const desiredStart = eventStart - targetCycleLead;
    const crossing = desiredStart - start >= minimumSeparateBuildUp
      ? eventsForPeriod(season.dates, isoDay(desiredStart), isoDay(desiredStart))
        .filter((event) => event.first < desiredStart)
      : [];
    const firstSafeStart = Math.max(desiredStart, ...crossing.map((event) => event.last + 1));
    const anchoredStart = nearbyMonday(firstSafeStart, Math.max(firstSafeStart - 3, start + minimumSeparateBuildUp),
      eventStart - minimumSeparateBuildUp, (day) =>
        !eventsForPeriod(season.dates, isoDay(day), isoDay(day)).some((event) => event.first < day));
    if (anchoredStart - start >= minimumSeparateBuildUp && eventStart - anchoredStart >= minimumSeparateBuildUp) {
      macros.push(fromParent(season, "Makrozyklus", `Aufbau vor ${highlight.title}`, { start, end: anchoredStart - 1 }));
      start = anchoredStart;
    }
    const macro = fromParent(season, "Makrozyklus", `Makrozyklus · ${highlight.title}`, { start, end: finish });
    macros.push({ ...macro, seasonHighlights: [highlight], phaseWindows: windows });
    start = finish + 1;
  }
  if (start <= bounds.end) {
    macros.push(fromParent(season, "Makrozyklus", "Weiterer Saisonverlauf", { start, end: bounds.end }));
  }
  return macros;
}

const phaseGoals: Record<MesoPhase, string> = {
  Einleitung: "Ausgangslage erfassen, Trainingsrhythmus festlegen und Ziele für den Zyklus klären.",
  Grundlagen: "Die für das Saisonziel nötigen Grundlagen aufbauen und mit einer Standortbestimmung überprüfen.",
  Vorbereitung: "Das Training auf den Wettkampf zuschneiden und die Abläufe für den Start festlegen.",
  Wettkampf: "Im Tapering die Ermüdung abbauen, wettkampfspezifische Reize erhalten und anschließend den Wettkampf bestreiten.",
  Übergang: "Nach dem Wettkampf regenerieren und die Rückkehr zum regulären Training vorbereiten.",
};

export function macroPhaseDrafts(macro: SeasonPlan, windows = macro.phaseWindows ?? defaultWindows): SeasonPlan[] {
  const bounds = calendarRange(macro);
  if (!bounds) return [];
  const targets = datedHighlights(macro);
  const groups: (typeof targets)[] = [];
  for (const target of targets) {
    const group = groups.at(-1);
    const last = group && Math.max(...group.map(({ end }) => end));
    if (group && last !== undefined && target.start < mondayOf(last) + 7) group.push(target);
    else groups.push([target]);
  }
  if (groups.length > 1) {
    let start = bounds.start;
    return groups.flatMap((group, index) => {
      const next = groups[index + 1]?.[0];
      const last = Math.max(...group.map(({ end }) => end));
      const boundary = next ? nearbyMonday(Math.floor((last + next.start + 1) / 2), last + 1, next.start) : bounds.end + 1;
      const phases = macroPhaseDrafts({
        ...macro, start: isoDay(start), end: isoDay(boundary - 1), seasonHighlights: group.map(({ highlight }) => highlight),
      }, windows);
      start = boundary;
      return phases;
    });
  }
  const event = targets[0];
  const eventEnd = event ? Math.max(...targets.map(({ end }) => end)) : bounds.end;
  const phases: SeasonPlan[] = [];
  const add = (phase: MesoPhase, start: number, end: number, name: string = phase, goal = phaseGoals[phase]) => {
    if (start > end) return;
    const draft = fromParent(macro, "Mesoplan", name, { start, end });
    draft.mesoPhase = phase;
    draft.goal = event && (phase === "Vorbereitung" || phase === "Wettkampf" || phase === "Übergang")
      ? `${event.highlight.title} · ${goal}`
      : goal;
    if (event && phase === "Wettkampf") draft.seasonHighlights = targets.map(({ highlight }) => highlight);
    phases.push(draft);
  };
  function addFoundation(start: number, stop: number, name: string) {
    if (start >= stop) return;
    const weekStart = mondayOf(start);
    const weekCount = Math.ceil((stop - weekStart) / 7);
    const count = Math.ceil(weekCount / maxFoundationWeeks);
    for (let index = 0; index < count; index++) {
      const first = Math.max(start, weekStart + Math.floor(weekCount * index / count) * 7);
      const next = Math.min(stop, weekStart + Math.floor(weekCount * (index + 1) / count) * 7);
      add("Grundlagen", first, next - 1, count === 1 ? name : `${name} ${index + 1}`);
    }
  }

  const stop = bounds.end + 1;
  const taperDays = event?.highlight.taperWeeks ? event.highlight.taperWeeks * 7 : windows.preparation;
  const taperStart = event ? event.start - taperDays <= bounds.start ? bounds.start : nearbyMonday(event.start - taperDays, bounds.start, event.start) : stop;
  const preparationWeeks = Math.min(3, Math.floor((taperStart - bounds.start) / 14));
  const preparationStart = event ? taperStart - preparationWeeks * 7 : stop;
  const introEnd = mondayOf(bounds.start) + 7;
  const foundationStart = preparationStart - bounds.start >= 28 ? introEnd : bounds.start;
  add("Einleitung", bounds.start, foundationStart - 1);
  addFoundation(foundationStart, preparationStart, "Grundlagen");

  if (event) {
    add("Vorbereitung", preparationStart, taperStart - 1);
    const recoveryStart = Math.min(stop, mondayOf(eventEnd) + 7);
    // The competition phase contains the final day and any remainder of that week.
    add("Wettkampf", taperStart, recoveryStart - 1);
    const recoveryEnd = Math.min(stop, recoveryStart + Math.round(windows.transition / 7) * 7);
    add("Übergang", recoveryStart, recoveryEnd - 1);
    addFoundation(recoveryEnd, stop, "Wiedereinstieg");
  }
  return phases;
}
