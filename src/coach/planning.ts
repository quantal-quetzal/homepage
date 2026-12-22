import { validReading } from "./interpretation.ts";
import type { Reading } from "./interpretation.ts";
export type PlanKind = "Saisonplan" | "Einheitenplanung" | "Mehrjahresplanung" | "Analyse" | "Jahresplan" | "Makrozyklus" | "Mesoplan" | "Mikrozyklus" | "Trainingseinheit" | "Trainingsplan";
export type PlanBlock = { title: string; dates: string; focus: string; detail: string; plannedVolume?: number; loadZone?: number; individualNote: string };
export type SessionSlot = { activity: string; minute?: number; duration?: number; trainingType?: TrainingType };
export type PlanWeekEntry = { weekday: number; slot: SessionSlot };
export type TrainingType = "swim" | "strength" | "other";
export const trainingTypes: TrainingType[] = ["swim", "strength", "other"];
export const trainingTypeLabels: Record<TrainingType, string> = { swim: "Schwimmen", strength: "Kraft", other: "Sonstiges" };
export function slotTrainingType(slot?: SessionSlot): TrainingType {
  if (slot?.trainingType) return slot.trainingType;
  const activity = slot?.activity.trim().toLocaleLowerCase("de-DE") ?? "";
  if (!activity || /^(schwimmen|schwimmtraining|wasser|swim)$/.test(activity)) return "swim";
  if (/^(kraft|krafttraining|gym|athletik)$/.test(activity)) return "strength";
  return "other";
}
export const trainingTypeOf = (plan: Pick<SeasonPlan, "trainingType" | "slot">): TrainingType => plan.trainingType ?? slotTrainingType(plan.slot);
export type SeasonPlan = {
  title: string;
  kind: PlanKind;
  volumeUnit: string;
  weeklyVolume: string;
  microcycleDays: number;
  loadZone?: number;
  individualNote: string;
  loadGuidance?: string;
  group: string;
  start: string;
  end: string;
  goal: string;
  sessions: string;
  trainingDays?: number[];
  dates: string;
  seasonHighlights?: SeasonHighlight[];
  mesoPhase?: MesoPhase;
  phaseWindows?: PhaseWindows;
  constraints: string;
  blocks: PlanBlock[];
  trainingText?: string;
  trainingType?: TrainingType;
  volumeMode?: "automatic" | "manual";
  slot?: SessionSlot;
  planWeek?: PlanWeekEntry[];
  customizedWeek?: boolean;
  seriesHints?: Reading[];
  adjustments?: Adjustment[];
};
export type SeasonHighlight = { title: string; start: string; end: string; source?: string;
  // Entries without a category are target competitions from older backups.
  category?: "target" | "competition" | "closure" | "note";
  blocked?: boolean;
  taperWeeks?: 1 | 2 | 3;
};
export const isTarget = (event: SeasonHighlight) => !event.category || event.category === "target";
export const isBlocked = (event: SeasonHighlight) => event.blocked ?? event.category !== "note";

export function frequencyLabel(plan: SeasonPlan) {
  const count = plan.sessions || plan.trainingDays?.length;
  return count ? `${count} ${Number(count) === 1 ? "Einheit" : "Einheiten"} pro Woche` : "";
}

export function blockedText(plan: SeasonPlan) {
  return calendarText({ dates: plan.dates, seasonHighlights: (plan.seasonHighlights ?? []).filter(isBlocked) });
}

export function acceptsLooseSessions(plan: SeasonPlan) {
  return ["Jahresplan", "Saisonplan", "Mehrjahresplanung", "Makrozyklus", "Mesoplan", "Mikrozyklus"].includes(plan.kind);
}
export const mesoPhases = ["Einleitung", "Grundlagen", "Vorbereitung", "Wettkampf", "Übergang"] as const;
export type MesoPhase = (typeof mesoPhases)[number];
export type PhaseWindows = { preparation: number; transition: number };

export function highlightLine({ title, start, end }: SeasonHighlight) {
  return start ? `${start}${end && end !== start ? ` – ${end}` : ""} · ${title}` : title;
}

export function calendarText(plan: Pick<SeasonPlan, "dates" | "seasonHighlights">) {
  return [...new Set([...plan.dates.split(/\r?\n/), ...(plan.seasonHighlights ?? []).map(highlightLine)]
    .map((line) => line.trim()).filter(Boolean))].join("\n");
}

export type PlanNode = { id: string; parentId: string; plan: SeasonPlan };
export type WorkspaceSnapshot = { rootPlan: SeasonPlan; subplans: PlanNode[]; activeNodeId: string };
export type Adjustment = { id: string; athlete: string; volume: string; zone: string; note: string };

export function newPlanId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  // getRandomValues is also available on HTTP origins in the local network.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

export const emptyPlan: SeasonPlan = {
  title: "", kind: "Jahresplan", volumeUnit: "", weeklyVolume: "", microcycleDays: 7,
  individualNote: "", group: "", start: "", end: "", goal: "", sessions: "",
  dates: "", constraints: "", blocks: [],
};

// Old plans with a saved volume retain it until the coach explicitly opts in.
export function automaticSessionVolume(plan: SeasonPlan) {
  return trainingTypeOf(plan) === "swim" &&
    (plan.volumeMode ?? (plan.weeklyVolume ? "manual" : "automatic")) === "automatic";
}

export function saveSessionText(plan: SeasonPlan, trainingText: string, readings: Reading[], meters: number | undefined): SeasonPlan {
  return { ...plan, trainingText, seriesHints: readings, ...(automaticSessionVolume(plan)
    ? { volumeMode: "automatic" as const, weeklyVolume: meters === undefined ? "" : String(meters), volumeUnit: meters === undefined ? "" : "m" }
    : { volumeMode: "manual" as const }) };
}

export const planKindLabels: Record<PlanKind, string> = {
  Mehrjahresplanung: "Mehrjahresplan",
  Jahresplan: "Jahresplan / Saison",
  Makrozyklus: "Makrozyklus",
  Mesoplan: "Mesozyklus",
  Mikrozyklus: "Mikrozyklus",
  Trainingseinheit: "Trainingseinheit",
  Trainingsplan: "Trainingsplan",
  Saisonplan: "Jahresplan / Saison",
  Einheitenplanung: "Einheitenplanung",
  Analyse: "Analyse",
};

export const nextPlanKind: Partial<Record<PlanKind, PlanKind>> = {
  Mehrjahresplanung: "Jahresplan",
  Saisonplan: "Makrozyklus",
  Jahresplan: "Makrozyklus",
  Makrozyklus: "Mesoplan",
  Mesoplan: "Mikrozyklus",
  Mikrozyklus: "Trainingseinheit",
};

const dayMs = 86_400_000;
export const dayValue = (value: string) => {
  const time = Date.parse(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(time) &&
    new Date(time).toISOString().slice(0, 10) === value ? time / dayMs : NaN;
};
// UTC day zero is Thursday. Prefer a nearby Monday within the available span.
export function nearbyMonday(day: number, min: number, max: number, allowed = (_day: number) => true): number {
  const preceding = day - ((day + 3) % 7 + 7) % 7;
  return [preceding, preceding + 7]
    .filter((candidate) => candidate >= min && candidate <= max && allowed(candidate))
    .sort((a, b) => Math.abs(a - day) - Math.abs(b - day))[0] ?? day;
}

export function mondayOf(day: number) {
  return day - ((day + 3) % 7 + 7) % 7;
}

export function firstIsoMonday(year: number) {
  return mondayOf(dayValue(String(year).padStart(4, "0") + "-01-04"));
}

export function isoWeek(day: number) {
  const monday = mondayOf(day);
  const year = Number(isoDay(monday + 3).slice(0, 4));
  return { year, week: (monday - firstIsoMonday(year)) / 7 + 1 };
}

export function weekInputValue(date: string) {
  const day = dayValue(date);
  if (!Number.isFinite(day)) return "";
  const { year, week } = isoWeek(day);
  return String(year).padStart(4, "0") + "-W" + String(week).padStart(2, "0");
}

export function weekInputDate(value: string, end: boolean) {
  const match = /^(\d{4})-W(\d{2})$/.exec(value);
  if (!match) return "";
  const year = Number(match[1]);
  const week = Number(match[2]);
  const monday = firstIsoMonday(year) + (week - 1) * 7;
  return week >= 1 && monday < firstIsoMonday(year + 1) ? isoDay(monday + (end ? 6 : 0)) : "";
}

export const hasSeasonWeeks = (plan: Pick<SeasonPlan, "kind">) =>
  plan.kind === "Jahresplan" || plan.kind === "Saisonplan" || plan.kind === "Mehrjahresplanung";

export function weeklySeasonRange(plan: Pick<SeasonPlan, "start" | "end">) {
  const start = dayValue(plan.start);
  const end = dayValue(plan.end);
  return {
    start: Number.isFinite(start) ? isoDay(mondayOf(start)) : plan.start,
    end: Number.isFinite(end) ? isoDay(mondayOf(end) + 6) : plan.end,
  };
}

export const isoDay = (day: number) => new Date(day * dayMs).toISOString().slice(0, 10);
const formatter = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });
const shortFormatter = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "UTC" });
export const dateLabel = (value: string) => Number.isFinite(dayValue(value)) ? formatter.format(dayValue(value) * dayMs) : "";
export const shortDateLabel = (value: string) => Number.isFinite(dayValue(value)) ? shortFormatter.format(dayValue(value) * dayMs) : "";
export function periodLabel({ start, end }: Pick<SeasonPlan, "start" | "end">) {
  if (start && start === end) return dateLabel(start);
  return [dateLabel(start), dateLabel(end)].filter(Boolean).join(" – ") || "Zeitraum offen";
}

const planTextFields = ["title", "group", "start", "end", "goal", "sessions", "dates", "constraints", "weeklyVolume", "volumeUnit", "individualNote"] as const;
const object = (value: unknown): Record<string, unknown> => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error("Objekt erwartet");
  return value as Record<string, unknown>;
};
const readText = (value: unknown) => {
  if (value === undefined) return "";
  if (typeof value !== "string") throw new Error("Text erwartet");
  return value;
};
const optionalZone = (value: unknown) => typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 8 ? { loadZone: value } : {};
const readArray = (value: unknown): unknown[] => {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error("Liste erwartet");
  return value;
};

function readSessionSlot(value: unknown): SessionSlot {
  const { activity, minute, duration, trainingType } = object(value);
  if ((minute !== undefined && (typeof minute !== "number" || !Number.isInteger(minute) || minute < 0 || minute >= 1440)) ||
      (duration !== undefined && (typeof duration !== "number" || !Number.isInteger(duration) || duration < 1 || duration > 1440)) ||
      (typeof minute === "number" && typeof duration === "number" && minute + duration > 1440)) {
    throw new Error("Ungültige Trainingszeit");
  }
  return { activity: readText(activity), ...(trainingType === "swim" || trainingType === "strength" || trainingType === "other" ? { trainingType } : {}), ...(typeof minute === "number" ? { minute } : {}),
    ...(typeof duration === "number" ? { duration } : {}) };
}

export function normalizePlan(value: unknown): SeasonPlan {
  const source = object(value);
  if (typeof source.kind !== "string" || !Object.hasOwn(planKindLabels, source.kind) || typeof source.title !== "string") {
    throw new Error("Unbekannte Planung");
  }
  const plan = { ...emptyPlan, kind: source.kind as PlanKind, ...optionalZone(source.loadZone) };
  for (const key of planTextFields) plan[key] = readText(source[key]);
  if (source.trainingType === "swim" || source.trainingType === "strength" || source.trainingType === "other") plan.trainingType = source.trainingType;
  if (source.volumeMode === "automatic" || source.volumeMode === "manual") plan.volumeMode = source.volumeMode;
  if (source.customizedWeek === true && plan.kind === "Mikrozyklus") plan.customizedWeek = true;
  if ([plan.start, plan.end].some((date) => date && !Number.isFinite(dayValue(date)))) throw new Error("Ungültiges Datum");
  if (typeof source.microcycleDays === "number" && Number.isSafeInteger(source.microcycleDays) && source.microcycleDays > 0) {
    plan.microcycleDays = source.microcycleDays;
  }
  if (plan.volumeUnit === "Einheiten/Woche") {
    plan.sessions ||= plan.weeklyVolume;
    plan.weeklyVolume = "";
    plan.volumeUnit = "";
  }
  plan.blocks = readArray(source.blocks).map((value) => {
    const block = object(value);
    return {
      title: readText(block.title), dates: readText(block.dates), focus: readText(block.focus),
      detail: readText(block.detail), individualNote: readText(block.individualNote),
      ...(typeof block.plannedVolume === "number" && Number.isFinite(block.plannedVolume) ? { plannedVolume: block.plannedVolume } : {}),
      ...optionalZone(block.loadZone),
    };
  });
  if (source.seasonHighlights !== undefined) {
    plan.seasonHighlights = readArray(source.seasonHighlights).map((value) => {
      const row = object(value);
      const title = readText(row.title);
      const start = readText(row.start);
      const end = readText(row.end);
      if (!title.trim() || [start, end].some((date) => date && !dateLabel(date))) throw new Error("Ungültiger Termin");
      const source = readText(row.source);
      const category = row.category;
      if (category !== undefined && category !== "target" && category !== "competition" && category !== "closure" && category !== "note") throw new Error("Unbekannte Terminart");
      if (row.blocked !== undefined && typeof row.blocked !== "boolean") throw new Error("Ungültige Trainingspause");
      return { title, start, end, ...(category ? { category } : {}),
        ...(row.taperWeeks === 1 || row.taperWeeks === 2 || row.taperWeeks === 3 ? { taperWeeks: row.taperWeeks } : {}),
        ...(typeof row.blocked === "boolean" ? { blocked: row.blocked } : {}), ...(source.startsWith("https://") ? { source } : {}) };
    });
  }
  if (source.phaseWindows !== undefined) {
    const windows = object(source.phaseWindows);
    const { preparation, transition } = windows;
    if (typeof preparation === "number" && Number.isSafeInteger(preparation) && preparation >= 0 &&
      typeof transition === "number" && Number.isSafeInteger(transition) && transition >= 0) {
      plan.phaseWindows = { preparation, transition };
    }
  }
  if (mesoPhases.includes(source.mesoPhase as MesoPhase)) plan.mesoPhase = source.mesoPhase as MesoPhase;
  if (source.trainingDays !== undefined) {
    plan.trainingDays = [...new Set(readArray(source.trainingDays).filter((day): day is number =>
      typeof day === "number" && Number.isInteger(day) && day >= 0 && day <= 6))].sort((a, b) => a - b);
  }
  if (source.slot !== undefined) plan.slot = readSessionSlot(source.slot);
  if (source.planWeek !== undefined) {
    plan.planWeek = readArray(source.planWeek).map((value) => {
      const row = object(value);
      if (typeof row.weekday !== "number" || !Number.isInteger(row.weekday) || row.weekday < 0 || row.weekday > 6) {
        throw new Error("Ungültiger Wochentag");
      }
      const slot = readSessionSlot(row.slot);
      if (!slot.activity.trim()) throw new Error("Eintrag der Planwoche ohne Titel/Ort");
      return { weekday: row.weekday, slot };
    });
  }
  if (source.trainingText !== undefined) plan.trainingText = readText(source.trainingText);
  if (source.seriesHints !== undefined) {
    const readings = readArray(source.seriesHints);
    if (!readings.every(validReading)) throw new Error("Ungültige Streckenangabe");
    plan.seriesHints = readings;
  }
  if (source.loadGuidance !== undefined) plan.loadGuidance = readText(source.loadGuidance);
  if (source.adjustments !== undefined) {
    plan.adjustments = readArray(source.adjustments).map((value) => {
      const row = object(value);
      const id = readText(row.id);
      if (!id) throw new Error("Individuelle Anpassung ohne Kennung");
      return { id, athlete: readText(row.athlete), volume: readText(row.volume), zone: readText(row.zone), note: readText(row.note) };
    });
    if (new Set(plan.adjustments.map((row) => row.id)).size !== plan.adjustments.length) throw new Error("Doppelte Kennung");
  }
  return clearMacroTrainingFields(plan);
}

export function clearMacroTrainingFields(plan: SeasonPlan): SeasonPlan {
  if (plan.kind !== "Makrozyklus") return plan;
  const { loadZone, loadGuidance, trainingDays, ...macro } = plan;
  return { ...macro, sessions: "", weeklyVolume: "", volumeUnit: "", microcycleDays: emptyPlan.microcycleDays };
}

export const workspaceVersion = 4;

export function serializeWorkspace(workspace: WorkspaceSnapshot, indentation?: number) {
  function storedPlan(plan: SeasonPlan) {
    if (plan.kind !== "Makrozyklus") return plan;
    const { sessions, weeklyVolume, volumeUnit, microcycleDays, trainingDays, loadZone, loadGuidance, ...macro } = plan;
    return macro;
  }
  return JSON.stringify({
    version: workspaceVersion,
    rootPlan: storedPlan(workspace.rootPlan),
    subplans: workspace.subplans.map((node) => ({ ...node, plan: storedPlan(node.plan) })),
    activeNodeId: workspace.activeNodeId,
  }, null, indentation);
}

export function alignSeasonWeeks(workspace: WorkspaceSnapshot): WorkspaceSnapshot {
  const seasons = new Map([["root", workspace.rootPlan] as const, ...workspace.subplans.map(({ id, plan }) => [id, plan] as const)]
    .filter(([, plan]) => hasSeasonWeeks(plan))
    .map(([id, plan]) => [id, { previous: plan, aligned: { ...plan, ...weeklySeasonRange(plan) } }] as const));
  return {
    ...workspace,
    rootPlan: seasons.get("root")?.aligned ?? workspace.rootPlan,
    subplans: workspace.subplans.map((node) => {
      const season = seasons.get(node.id);
      if (season) return { ...node, plan: season.aligned };
      const parent = seasons.get(node.parentId);
      if (!parent || node.plan.kind !== "Makrozyklus") return node;
      const { previous, aligned } = parent;
      const start = node.plan.start && node.plan.start === previous.start ? aligned.start : node.plan.start;
      const end = node.plan.end && node.plan.end === previous.end ? aligned.end : node.plan.end;
      return start === node.plan.start && end === node.plan.end ? node : { ...node, plan: { ...node.plan, start, end } };
    }),
  };
}

export function fitsMesoWeek(week: Pick<SeasonPlan, "start" | "end">, phase: Pick<SeasonPlan, "start" | "end">) {
  return Boolean(week.start && week.end && phase.start && phase.end && phase.start <= week.start && week.end <= phase.end);
}

const automaticWeekPrefix = (mesoId: string) => `week:${mesoId}:`;

export function isAutomaticWeek(node: PlanNode) {
  return node.plan.kind === "Mikrozyklus" && node.id.startsWith(automaticWeekPrefix(node.parentId));
}

export function isEmptyAutomaticWeek(node: PlanNode, occupied: Set<string>) {
  return isAutomaticWeek(node) &&
    !occupied.has(node.id) && !node.plan.customizedWeek && node.plan.planWeek === undefined && !node.plan.trainingText && !node.plan.adjustments?.length &&
    !node.plan.blocks.length && !node.plan.individualNote && !node.plan.goal && !node.plan.constraints;
}

export function ensureMesoWeeks(workspace: WorkspaceSnapshot): WorkspaceSnapshot {
  const sources = new Map(workspace.subplans.map((node) => [node.id, node]));
  const occupied = new Set(workspace.subplans.map((node) => node.parentId));
  const subplans = workspace.subplans.filter((node) => {
    if (!isEmptyAutomaticWeek(node, occupied)) return true;
    const meso = sources.get(node.parentId)?.plan;
    return meso?.kind === "Mesoplan" && node.plan.start >= meso.start && node.plan.end <= meso.end;
  });
  const children = new Map<string, PlanNode[]>();
  for (const node of subplans) {
    if (node.plan.kind !== "Mikrozyklus") continue;
    const siblings = children.get(node.parentId);
    if (siblings) siblings.push(node);
    else children.set(node.parentId, [node]);
  }
  const parents = workspace.subplans.filter(({ plan }) => plan.kind === "Mesoplan");
  if (workspace.rootPlan.kind === "Mesoplan") parents.unshift({ id: "root", parentId: "", plan: workspace.rootPlan });
  const ids = new Set(subplans.map(({ id }) => id));
  for (const { id, plan } of parents) {
    const start = dayValue(plan.start);
    const end = dayValue(plan.end);
    if (!(start <= end)) continue;
    const existing = (children.get(id) ?? []).flatMap(({ plan }) => {
      const first = dayValue(plan.start);
      const last = dayValue(plan.end);
      return first <= last ? [{ first, last }] : [];
    }).sort((a, b) => a.first - b.first);
    let cursor = start;
    let index = 0;
    while (cursor <= end) {
      while (existing[index] && existing[index]!.last < cursor) index++;
      const occupied = existing[index];
      if (occupied && occupied.first <= cursor) { cursor = occupied.last + 1; continue; }
      const last = Math.min(end, mondayOf(cursor) + 6, occupied ? occupied.first - 1 : end);
      const date = isoDay(cursor);
      const { week } = isoWeek(cursor);
      const preferred = automaticWeekPrefix(id) + date;
      const childId = ids.has(preferred) ? preferred + ":" + newPlanId() : preferred;
      ids.add(childId);
      subplans.push({
        id: childId, parentId: id,
        plan: { ...emptyPlan, kind: "Mikrozyklus", title: `KW ${week}`, start: date, end: isoDay(last), group: plan.group },
      });
      cursor = last + 1;
    }
  }
  const activeNodeId = workspace.activeNodeId === "root" || ids.has(workspace.activeNodeId) ? workspace.activeNodeId : "root";
  return { ...workspace, subplans, activeNodeId };
}

export function readWorkspace(value: unknown): WorkspaceSnapshot {
  const source = object(value);
  if (source.version !== undefined && source.version !== 2 && source.version !== 3 && source.version !== workspaceVersion) throw new Error("Unbekannte Dateiversion");
  const rootPlan = normalizePlan(source.rootPlan ?? source.plan ?? source);
  const subplans = readArray(source.subplans).map((value) => {
    const record = object(value);
    return { id: readText(record.id), parentId: readText(record.parentId), plan: normalizePlan(record.plan) };
  });
  const nodes = new Map(subplans.map((node) => [node.id, node]));
  if (nodes.size !== subplans.length || nodes.has("root") || nodes.has("")) throw new Error("Ungültige Kennungen");
  const legacyLeaves = new Map<string, PlanNode[]>();
  for (const node of subplans) {
    const parent = node.parentId === "root" ? rootPlan : nodes.get(node.parentId)?.plan;
    const kind = node.plan.kind === "Saisonplan" ? "Jahresplan" : node.plan.kind;
    if (kind === "Trainingsplan" && (parent?.kind === "Trainingseinheit" || parent?.kind === "Einheitenplanung")) {
      legacyLeaves.set(node.parentId, [...(legacyLeaves.get(node.parentId) ?? []), node]);
    } else if (!parent || (nextPlanKind[parent.kind] !== kind &&
      !(acceptsLooseSessions(parent) && kind === "Trainingseinheit"))) {
      throw new Error("Ungültige Hierarchie");
    }
  }
  // Kind validation also bounds tree depth and rules out cycles.
  const active = nodes.get(readText(source.activeNodeId));
  const migrated = subplans.filter((node) => node.plan.kind !== "Trainingsplan").map((node) =>
    ({ ...node, plan: integrateTrainingPlans(node.plan, legacyLeaves.get(node.id) ?? []) }));
  return ensureMesoWeeks(alignSeasonWeeks({
    rootPlan: integrateTrainingPlans(rootPlan, legacyLeaves.get("root") ?? []),
    subplans: migrated,
    activeNodeId: active?.plan.kind === "Trainingsplan" ? active.parentId : active?.id ?? "root",
  }));
}

export const escapeMarkdown = (text: string) => text.replace(/[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/g, (character) => "\\" + character);

export function blocksToMarkdown(blocks: PlanBlock[], volumeUnit = "") {
  return blocks.map((block) => [
    `### ${escapeMarkdown(block.title.replace(/\s+/g, " ").trim() || "Trainingsinhalt")}`,
    ...[block.dates, block.focus, block.detail,
      block.plannedVolume !== undefined ? `Gespeicherter Umfang: ${block.plannedVolume} ${volumeUnit}`.trimEnd() : ""].filter(Boolean).map(escapeMarkdown),
  ].join("\n\n")).join("\n\n");
}

function integrateTrainingPlans(unit: SeasonPlan, leaves: PlanNode[]): SeasonPlan {
  if (!sessionLevel(unit)) return unit;
  const { blocks, ...fields } = unit;
  const sections = [unit.trainingText ?? "", blocksToMarkdown(blocks, unit.volumeUnit)];
  const notes = [unit.individualNote, ...blocks.map((block) => block.individualNote)];
  const adjustments = [...(unit.adjustments ?? [])];
  for (const { id, plan } of leaves) {
    const contents = [plan.trainingText ?? "", blocksToMarkdown(plan.blocks, plan.volumeUnit)];
    const frame = [
      plan.group && plan.group !== unit.group && `Gruppe / Person: ${plan.group}`,
      (plan.start || plan.end) && (plan.start !== unit.start || plan.end !== unit.end) && `Früherer Zeitraum: ${periodLabel(plan)}`,
      plan.goal !== unit.goal && plan.goal,
      plan.constraints !== unit.constraints && plan.constraints,
      plan.dates !== unit.dates && plan.dates,
      plan.sessions && plan.sessions !== unit.sessions && `Frühere Einheiten pro Woche: ${plan.sessions}`,
      plan.weeklyVolume && (plan.weeklyVolume !== unit.weeklyVolume || plan.volumeUnit !== unit.volumeUnit) && `Gespeicherter Umfang: ${plan.weeklyVolume} ${plan.volumeUnit}`.trimEnd(),
    ].filter((line): line is string => typeof line === "string" && Boolean(line));
    const section = [...frame.map(escapeMarkdown), ...contents].filter(Boolean);
    if (section.length) {
      if (leaves.length > 1 || (plan.title && plan.title !== "Trainingsplan")) {
        section.unshift(`## ${escapeMarkdown(plan.title.replace(/\s+/g, " ").trim() || "Trainingsplan")}`);
      }
      sections.push(section.join("\n\n"));
    }
    notes.push(plan.individualNote, ...plan.blocks.map((block) => block.individualNote));
    for (const row of plan.adjustments ?? []) {
      let rowId = row.id;
      while (adjustments.some((item) => item.id === rowId)) rowId = `${id}:${rowId}`;
      adjustments.push({ ...row, id: rowId });
    }

  }
  const trainingText = sections.filter(Boolean).join("\n\n");
  return {
    ...fields,
    kind: "Trainingseinheit",
    blocks: [],
    individualNote: [...new Set(notes.filter(Boolean))].join("\n\n"),
    ...(trainingText ? { trainingText } : {}),
    ...(adjustments.length ? { adjustments } : {}),
  };
}

export const sessionLevel = (plan: SeasonPlan) => plan.kind === "Trainingseinheit" || plan.kind === "Trainingsplan" || plan.kind === "Einheitenplanung";
export const hasTrainingPlan = (plan: SeasonPlan) => plan.kind === "Trainingseinheit" &&
  (Boolean(plan.trainingText?.trim()) || plan.blocks.some((block) => Boolean([block.title, block.focus, block.detail].some((value) => value.trim()))));

export function periodIssue(plan: SeasonPlan, parent?: SeasonPlan) {
  if (plan.start && plan.end && plan.start > plan.end) return "Das Ende liegt vor dem Start.";
  if (sessionLevel(plan) && plan.start && plan.end && plan.start !== plan.end) return "Eine Trainingseinheit braucht einen einzelnen Termin.";
  if ([plan.start, plan.end].some((date) => date && parent &&
    ((parent.start && date < parent.start) || (parent.end && date > parent.end)))) {
    return "Der Zeitraum liegt teilweise außerhalb des übergeordneten Plans.";
  }
  return "";
}

const months = ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"];
const germanDate = (day: string, month: number, year: string) => dayValue(`${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`);

export function competitionDates(text: string) {
  return text.split(/\r?\n/).map((value) => {
    const line = value.trim();
    const prefix = /^(\d{4}-\d{2}-\d{2})(?:\s+[–-]\s+(\d{4}-\d{2}-\d{2}))?\s+·\s+/.exec(line);
    if (prefix?.[1]) {
      const first = dayValue(prefix[1]);
      const last = dayValue(prefix[2] ?? prefix[1]);
      return first <= last ? { line, first, last } : { line, first: Infinity, last: -Infinity };
    }
    const dates = [...line.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)].map((match) => dayValue(match[0]));
    for (const [, start, day, month, year] of line.matchAll(/\b(?:(\d{1,2})\.\s*[-–—]\s*)?(\d{1,2})\.(\d{1,2})\.(\d{4})\b/g)) {
      dates.push(germanDate(day!, Number(month), year!));
      if (start) dates.push(germanDate(start, Number(month), year!));
    }
    const pattern = new RegExp(`\\b(?:(\\d{1,2})\\.\\s*[-–—]\\s*)?(\\d{1,2})\\.\\s+(${months.join("|")})\\s+(\\d{4})\\b`, "gi");
    for (const [, start, day, month, year] of line.matchAll(pattern)) {
      const number = months.indexOf(month!.toLowerCase()) + 1;
      dates.push(germanDate(day!, number, year!));
      if (start) dates.push(germanDate(start, number, year!));
    }
    const valid = dates.filter(Number.isFinite);
    return { line: line.trim(), first: Math.min(...valid), last: Math.max(...valid) };
  }).filter(({ line }) => line);
}

const seasonLevel = (plan: SeasonPlan) => plan.kind === "Jahresplan" || plan.kind === "Saisonplan";
const anchorDays = (dates: string, first: number, last: number) => {
  const events = competitionDates(dates).filter((event) => Number.isFinite(event.first) && first <= event.first && event.last <= last);
  // A cut may fall at the end of one event, provided it does not split another one.
  return [...new Set(events.map((event) => event.last))].filter((day) => day < last &&
    !events.some((event) => event.first <= day && event.last > day)).sort((a, b) => a - b);
};

function distributeAnchors(days: number[], count: number, first: number, last: number) {
  const size = Math.min(days.length, count - 1);
  if (size === days.length) return days;
  const chosen: number[] = [];
  let from = 0;
  for (let index = 0; index < size; index++) {
    const target = first + ((last - first + 1) * (index + 1)) / count;
    const limit = days.length - size + index;
    let best = from;
    for (let option = from + 1; option <= limit; option++) {
      if (Math.abs(days[option]! - target) < Math.abs(days[best]! - target)) best = option;
    }
    chosen.push(days[best]!);
    from = best + 1;
  }
  return chosen;
}

export function recommendedChildCount(parent: SeasonPlan, existing: number) {
  if (existing) return 1;
  const days = dayValue(parent.end) - dayValue(parent.start) + 1;
  const bounded = Number.isFinite(days) && days > 0;
  if (parent.kind === "Mehrjahresplanung" && bounded) return Math.min(24, Number(parent.end.slice(0, 4)) - Number(parent.start.slice(0, 4)) + 1);
  if (seasonLevel(parent)) return Math.min(3, anchorDays(parent.dates, dayValue(parent.start), dayValue(parent.end)).length + 1);
  if (parent.kind === "Makrozyklus") return bounded ? Math.min(days, mesoPhases.length) : 1;
  if (parent.kind === "Mesoplan" && bounded) return Math.min(24, Math.ceil(days / parent.microcycleDays));
  if (parent.kind === "Mikrozyklus" && bounded && (parent.sessions || parent.trainingDays?.length)) {
    const frequency = Number(parent.sessions || parent.trainingDays?.length);
    return Math.max(1, Math.min(24, Math.round(frequency * days / 7) || 1));
  }
  return 1;
}

export function eventsForPeriod(text: string, start: string, end: string) {
  const first = dayValue(start);
  const last = dayValue(end);
  if (!(first <= last)) return [];
  const events = competitionDates(text).filter((event) => Number.isFinite(event.first) && event.first <= last && event.last >= first);
  return [...new Map(events.map((event) => [event.line, event])).values()];
}

type ChildDraftOptions = {
  siblings?: SeasonPlan[];
  alignWithEvents?: boolean;
  keepEventDaysFree?: boolean;
  minimumPhaseDays?: number;
};

function longestOpenPeriod(first: number, last: number, siblings: SeasonPlan[]) {
  const occupied = siblings.flatMap(({ start, end }) => {
    const from = Math.max(first, dayValue(start));
    const to = Math.min(last, dayValue(end));
    return Number.isFinite(from) && from <= to ? [{ from, to }] : [];
  }).sort((a, b) => a.from - b.from);
  let largest = { from: NaN, to: NaN };
  let maxDays = 0;
  let from = first;
  for (const range of [...occupied, { from: last + 1, to: last }]) {
    if (range.from - from > maxDays) {
      largest = { from, to: range.from - 1 };
      maxDays = range.from - from;
    }
    from = Math.max(from, range.to + 1);
  }
  return largest;
}

export function childDrafts(parent: SeasonPlan, count: number, existing: number, inherit: boolean, options: ChildDraftOptions = {}): SeasonPlan[] {
  const kind = nextPlanKind[parent.kind];
  if (!kind) return [];
  let first = dayValue(parent.start);
  let last = dayValue(parent.end);
  if (existing && kind !== "Trainingseinheit") {
    const open = options.siblings && first <= last ? longestOpenPeriod(first, last, options.siblings) : null;
    first = open?.from ?? NaN;
    last = open?.to ?? NaN;
  }
  const duration = last - first + 1;
  const cyclePeriods = kind !== "Trainingseinheit" && duration >= count;
  const wantedAnchors = options.alignWithEvents ?? seasonLevel(parent);
  const minimum = options.minimumPhaseDays ?? 1;
  const anchorCandidates = cyclePeriods && wantedAnchors
    ? anchorDays(parent.dates, first, last).filter((date) => date - first + 1 >= minimum && last - date >= minimum) : [];
  const anchoredCuts = distributeAnchors(anchorCandidates, count, first, last).map((date) => date + 1);
  const blocked = options.keepEventDaysFree && kind === "Trainingseinheit"
    ? eventsForPeriod(parent.dates, parent.start, parent.end).sort((a, b) => a.first - b.first) : [];
  const free: { start: number; length: number; offset: number }[] = [];
  if (blocked.length && duration > 0) {
    // Work with intervals so drafts remain bounded even for unusual long date ranges.
    let cursor = first;
    let offset = 0;
    for (const event of [...blocked, { first: last + 1, last }]) {
      const length = event.first - cursor;
      if (length > 0) {
        free.push({ start: cursor, length, offset });
        offset += length;
      }
      cursor = Math.max(cursor, event.last + 1);
    }
  }
  const availableDays = blocked.length ? free.reduce((sum, range) => sum + range.length, 0) : duration;
  const cuts = [first, ...anchoredCuts, last + 1];
  const protectedEvents = cyclePeriods && wantedAnchors ? eventsForPeriod(parent.dates, isoDay(first), isoDay(last)) : [];
  const allowedCut = (day: number) => !protectedEvents.some((event) => event.first < day && day <= event.last);
  const eventEdges = protectedEvents.flatMap((event) => [event.first, event.last + 1]);
  while (cyclePeriods && cuts.length < count + 1) {
    let candidate: { index: number; day: number; length: number } | undefined;
    for (let index = 0; index + 1 < cuts.length; index++) {
      const left = cuts[index]!;
      const right = cuts[index + 1]!;
      const length = right - left;
      if (length <= (candidate?.length ?? 1)) continue;
      const middle = Math.floor((left + right) / 2);
      const day = [middle, ...eventEdges].filter((edge) => left < edge && edge < right && allowedCut(edge))
        .sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
      if (day !== undefined) candidate = { index: index + 1, day, length };
    }
    if (!candidate) break;
    cuts.splice(candidate.index, 0, candidate.day);
  }
  const firstYear = Number.isFinite(first) ? isoWeek(first).year : NaN;
  const lastYear = Number.isFinite(last) ? isoWeek(last).year : NaN;
  const calendarYears = lastYear - firstYear + 1;
  const calendarCuts = kind === "Jahresplan" && !existing && count === calendarYears && !anchoredCuts.length
    ? Array.from({ length: count - 1 }, (_, index) => firstIsoMonday(firstYear + index + 1)) : [];
  const rhythmCuts = kind === "Mikrozyklus" && !anchoredCuts.length && count === Math.ceil(duration / parent.microcycleDays)
    ? Array.from({ length: count - 1 }, (_, index) => first + (index + 1) * parent.microcycleDays) : [];
  const preferred = calendarCuts.length ? calendarCuts : rhythmCuts;
  if (preferred.length && preferred.every(allowedCut)) cuts.splice(1, cuts.length - 2, ...preferred);
  if (kind === "Jahresplan" || kind === "Makrozyklus" || kind === "Mesoplan" || (kind === "Mikrozyklus" && (!rhythmCuts.length || parent.microcycleDays % 7 === 0))) {
    for (let index = 1; index < cuts.length - 1; index++) {
      const day = cuts[index]!;
      if (kind === "Jahresplan" || !anchoredCuts.includes(day)) cuts[index] = nearbyMonday(day, cuts[index - 1]! + 1, cuts[index + 1]! - 1, allowedCut);
    }
  }
  return Array.from({ length: count }, (_, index) => {
    const number = existing + index + 1;
    let start = "";
    let end = "";
    if (kind === "Trainingseinheit" && (!existing || options.siblings) && availableDays > 0) {
      const offset = Math.floor(index * availableDays / count);
      const range = free.find((candidate) => offset < candidate.offset + candidate.length);
      start = end = isoDay(range ? range.start + offset - range.offset : first + offset);
    } else if (cyclePeriods && cuts.length === count + 1) {
      start = isoDay(cuts[index]!);
      end = isoDay(cuts[index + 1]! - 1);
    }
    const title = kind === "Jahresplan" && start ? `Saison ${start.slice(0, 4)}`
      : kind === "Mesoplan" && count === mesoPhases.length && !existing ? mesoPhases[index]!
      : `${planKindLabels[kind]} ${number}`;
    const dates = eventsForPeriod(parent.dates, start, end).map((event) => event.line).join("\n");
    const draft: SeasonPlan = { ...emptyPlan, kind, title, start, end, group: parent.group, dates };
    if (inherit) {
      if (!seasonLevel(parent) && parent.kind !== "Mehrjahresplanung") draft.goal = parent.goal;
      draft.constraints = parent.constraints;
      if (!sessionLevel(draft)) {
        draft.sessions = parent.sessions;
        if (parent.trainingDays) draft.trainingDays = parent.trainingDays;
        draft.weeklyVolume = parent.weeklyVolume;
        draft.volumeUnit = parent.volumeUnit;
      }
    }
    return clearMacroTrainingFields(draft);
  });
}

export function branchNodes(nodes: PlanNode[], id: string) {
  const branch = nodes.filter((node) => node.id === id);
  for (const node of branch) branch.push(...nodes.filter((child) => child.parentId === node.id));
  return branch;
}

export function copyMicrocycleContents(nodes: PlanNode[], source: PlanNode, target: PlanNode): PlanNode[] {
  const branch = branchNodes(nodes, source.id).slice(1);
  const ids = new Map(branch.map((node) => [node.id, newPlanId()]));
  const first = dayValue(target.plan.start);
  const last = dayValue(target.plan.end);
  const sourceFirst = dayValue(source.plan.start);
  const move = (date: string) => {
    const day = dayValue(date) - sourceFirst + first;
    return day >= first && day <= last ? isoDay(day) : "";
  };
  return branch.map((node) => {
    const { adjustments, ...plan } = node.plan;
    void adjustments;
    return {
      id: ids.get(node.id)!, parentId: ids.get(node.parentId) ?? target.id,
      plan: { ...plan, start: move(plan.start), end: move(plan.end), dates: "", individualNote: "",
        blocks: plan.blocks.map((block) => ({ ...block, dates: "", individualNote: "" })) },
    };
  });
}
