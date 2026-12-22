import { competitionDates, dayValue, isoDay } from "./planning.ts";
import type { PlanNode, SeasonPlan } from "./planning.ts";

export type DateRange = { start: number; end: number };

export function calendarRange(plan: Pick<SeasonPlan, "start" | "end">): DateRange | null {
  const start = dayValue(plan.start);
  const end = dayValue(plan.end);
  return start <= end ? { start, end } : null;
}

export function clipRange(range: DateRange, frame: DateRange): DateRange | null {
  const start = Math.max(range.start, frame.start);
  const end = Math.min(range.end, frame.end);
  return start <= end ? { start, end } : null;
}

export function timelinePosition(range: DateRange, frame: DateRange) {
  const length = frame.end - frame.start + 1;
  return { left: (range.start - frame.start) / length * 100, width: (range.end - range.start + 1) / length * 100 };
}

export function rangeScale(frame: DateRange) {
  const first = new Date(`${isoDay(frame.start)}T00:00:00Z`);
  const year = first.getUTCFullYear();
  const monthly = frame.end - frame.start < 430;
  const step = monthly ? 1 : Math.max(1, Math.ceil((frame.end - frame.start + 1) / (366 * 15)));
  const label = new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", ...(monthly ? { month: "short" } : { year: "numeric" }) });
  let index = monthly ? first.getUTCMonth() : 0;
  const markers: { key: string; label: string; range: DateRange }[] = [];
  const boundary = (offset: number) => dayValue(`${String(year + (monthly ? Math.floor(offset / 12) : offset)).padStart(4, "0")}-${String(monthly ? offset % 12 + 1 : 1).padStart(2, "0")}-01`);
  for (let start = boundary(index); start <= frame.end; start = boundary(index)) {
    const next = boundary(index + step);
    const range = clipRange({ start, end: Number.isFinite(next) ? next - 1 : frame.end }, frame);
    if (range) markers.push({ key: isoDay(start), label: label.format(new Date(`${isoDay(start)}T00:00:00Z`)), range });
    index += step;
  }
  return markers;
}

export function orderedPlans(nodes: PlanNode[]) {
  return [...nodes].sort((a, b) => (a.plan.start || a.plan.end || "9999-99").localeCompare(b.plan.start || b.plan.end || "9999-99"));
}

export function calendarEvents(lines: string[], frame: DateRange | null) {
  const events = [...new Map(lines.flatMap(competitionDates).map((event) => [event.line, event])).values()];
  return events.map(({ line, first, last }) => {
    const range = Number.isFinite(first) ? { start: first, end: last } : null;
    return { line, range, visible: frame && range ? clipRange(range, frame) : null };
  }).sort((a, b) => (a.range?.start ?? Infinity) - (b.range?.start ?? Infinity));
}

export function unitDate(plan: Pick<SeasonPlan, "start" | "end">) {
  return dayValue(plan.start || plan.end);
}
