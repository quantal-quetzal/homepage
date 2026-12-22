import { newPlanId, dayValue, isTarget, isoWeek, mondayOf, nearbyMonday } from "./planning.ts";
import type { SeasonHighlight } from "./planning.ts";
import type { MesoPhase } from "./planning.ts";
import type { DateRange } from "./calendar.ts";

export type Macro = DateRange & { id: string; title: string; phase?: MesoPhase; proposed?: import("./planning.ts").SeasonPlan };
export type Move = "start" | "end" | "move";

export function proposeMacros(frame: DateRange, events: SeasonHighlight[]): Macro[] {
  const highlights = events.filter(isTarget)
    .map((event) => ({ day: dayValue(event.end || event.start), first: dayValue(event.start), title: event.title }))
    .filter(({ day }) => day >= frame.start && day <= frame.end)
    .sort((a, b) => a.day - b.day);
  const cuts = highlights.filter(({ day }, index) => day !== highlights[index - 1]?.day).map((highlight, index, entries) => {
    const next = entries[index + 1];
    const start = highlight.day + 1;
    const limit = Math.min(frame.end, next?.first ?? frame.end);
    return { day: nearbyMonday(start, start, limit) - 1, title: highlight.title };
  });
  if (!cuts.length || cuts[cuts.length - 1]!.day < frame.end) cuts.push({ day: frame.end, title: "" });
  return cuts.map(({ day, title }, index) => ({
    id: newPlanId(), start: index ? cuts[index - 1]!.day + 1 : frame.start, end: day,
    title: title && title !== "Highlight" ? title : "Makrozyklus " + (index + 1),
  }));
}

export function macroGaps(frame: DateRange, macros: Macro[]): DateRange[] {
  const gaps: DateRange[] = [];
  let start = frame.start;
  for (const macro of macros) {
    if (start < macro.start) gaps.push({ start, end: macro.start - 1 });
    start = macro.end + 1;
  }
  if (start <= frame.end) gaps.push({ start, end: frame.end });
  return gaps;
}

// A shared edge stays shared. A free edge can close a gap and push the
// adjacent edge, leaving each affected block at least one day long.
export function moveMacro(macros: Macro[], frame: DateRange, index: number, mode: Move, delta: number): Macro[] {
  const current = macros[index];
  if (!current || !Number.isSafeInteger(delta)) return macros;
  const previous = macros[index - 1];
  const next = macros[index + 1];
  const min = previous ? previous.start + 1 : frame.start;
  const max = next ? next.end - 1 : frame.end;
  const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
  let { start, end } = current;
  if (mode === "move") {
    const shift = clamp(delta, min - start, max - end);
    start += shift;
    end += shift;
  } else if (mode === "start") start = clamp(start + delta, min, end);
  else end = clamp(end + delta, start, max);
  if (start === current.start && end === current.end) return macros;
  return macros.map((macro, position) => {
    if (position === index) return { ...macro, start, end };
    if (previous && position === index - 1 && (previous.end >= start || previous.end + 1 === current.start)) {
      return { ...macro, end: start - 1 };
    }
    if (next && position === index + 1 && (next.start <= end || next.start === current.end + 1)) {
      return { ...macro, start: end + 1 };
    }
    return macro;
  });
}

export function timelineWeeks(frame: DateRange) {
  const weeks = [];
  for (let monday = mondayOf(frame.start); monday <= frame.end; monday += 7) {
    weeks.push({
      start: Math.max(monday, frame.start),
      end: Math.min(monday + 6, frame.end),
      number: isoWeek(monday).week,
    });
  }
  return weeks;
}

export function moveMacroByWeek(macros: Macro[], frame: DateRange, index: number, mode: Move, dayDelta: number) {
  const current = macros[index];
  if (!current) return macros;
  const steps = Math.round(dayDelta / 7);
  if (!steps) return macros;
  const previous = macros[index - 1];
  const next = macros[index + 1];
  const minimum = previous ? previous.start + 1 : frame.start;
  const maximum = next ? next.end - 1 : frame.end;
  if (mode === "move") {
    const shift = Math.min(Math.floor((maximum - current.end) / 7), Math.max(Math.ceil((minimum - current.start) / 7), steps));
    return moveMacro(macros, frame, index, mode, shift * 7);
  }
  // Start handles snap to Monday, inclusive end handles to Sunday.
  const boundary = mode === "start" ? current.start : current.end + 1;
  const low = mode === "start" ? minimum : current.start + 1;
  const high = mode === "start" ? current.end : maximum + 1;
  const first = mondayOf(low + 6);
  const last = mondayOf(high);
  if (first > last) return macros;
  const requested = mondayOf(boundary + steps * 7 + 3);
  const target = Math.min(last, Math.max(first, requested));
  if ((steps > 0 && target <= boundary) || (steps < 0 && target >= boundary)) return macros;
  return moveMacro(macros, frame, index, mode, target - boundary);
}
