import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PointerEvent } from "react";
import { Plus, Printer, Undo2, X } from "lucide-react";
import { CreationDialog, Field } from "./CreationDialog";
import { calendarRange, clipRange, timelinePosition } from "./calendar";
import type { DateRange } from "./calendar";
import { macroPhaseDrafts } from "./periodization";
import { macroGaps, moveMacro, moveMacroByWeek, proposeMacros, timelineWeeks } from "./macroTimeline";
import type { Macro, Move } from "./macroTimeline";
import { newPlanId, dayValue, emptyPlan, eventsForPeriod, mesoPhases, nearbyMonday, isTarget, isoDay, periodLabel } from "./planning";
import type { MesoPhase, PlanNode, SeasonHighlight, SeasonPlan, WorkspaceSnapshot } from "./planning";

const months = new Intl.DateTimeFormat("de-DE", { month: "short", timeZone: "UTC" });
const rangeLabel = (range: DateRange) => periodLabel({ start: isoDay(range.start), end: isoDay(range.end) });
const eventType = (event: SeasonHighlight) => isTarget(event) ? "highlight" : event.category === "competition" ? "competition" : "period";
const labels = { highlight: "Highlights", competition: "Wettkämpfe", period: "Besondere Zeiträume" };
type MarkerType = keyof typeof labels;

export function MacroPlanner({ plan, frame, existing = [], asCopy, meso, onCreate, onCancel }: {
  plan: SeasonPlan; frame: DateRange; existing?: SeasonPlan[]; asCopy: boolean;
  meso?: { existing: PlanNode[]; children: PlanNode[]; events: SeasonHighlight[] };
  onCreate: (workspace: WorkspaceSnapshot) => void; onCancel: () => void;
}) {
  const [events, setEvents] = useState(meso?.events ?? plan.seasonHighlights ?? []);
  const cycleName = meso ? "Mesozyklus" : "Makrozyklus";
  const cyclePlural = meso ? "Mesozyklen" : "Makrozyklen";
  const propose = (): Macro[] => meso ? macroPhaseDrafts({ ...plan, seasonHighlights: events }).flatMap((phase) => {
    const range = calendarRange(phase);
    return range ? [{ ...range, id: newPlanId(), title: phase.title, phase: phase.mesoPhase ?? "Grundlagen", proposed: phase }] : [];
  }) : proposeMacros(frame, events);
  const [macros, setMacros] = useState<Macro[]>(() => {
    const previous = meso?.existing ?? existing.map((cycle) => ({ id: newPlanId(), plan: cycle }));
    const saved = previous.flatMap(({ id, plan: cycle }) => {
      const range = calendarRange(cycle);
      return range ? [{ ...range, id, title: cycle.title, ...(cycle.mesoPhase ? { phase: cycle.mesoPhase } : {}) }] : [];
    }).sort((a, b) => a.start - b.start);
    const valid = saved.every((row, i) =>
      row.start >= (i === 0 ? frame.start : saved[i - 1]!.end + 1) && row.end <= frame.end);
    return saved.length && valid ? saved : propose();
  });
  const [history, setHistory] = useState<Macro[][]>([]);
  const [selected, setSelected] = useState("");
  const [markerType, setMarkerType] = useState<MarkerType | null>(null);
  const [editingEvent, setEditingEvent] = useState<number | null>(null);
  const [splitDay, setSplitDay] = useState("");
  const [preview, setPreview] = useState<Macro[] | null>(null);
  const axis = useRef<HTMLDivElement>(null);
  const drag = useRef<{ index: number; mode: Move; x: number; width: number; pointer: number } | null>(null);
  const selectId = useId();
  const rows = preview ?? macros;
  const gaps = macroGaps(frame, rows);
  const highlightWarnings = (meso ? [] : events.filter(isTarget)).flatMap((event) => {
    const range = calendarRange({ start: event.start, end: event.end || event.start });
    if (!range) return [];
    const occupied = rows.flatMap((row) => {
      const covered = clipRange(row, range);
      return covered ? [{ ...row, ...covered }] : [];
    });
    const uncovered = macroGaps(range, occupied);
    if (!occupied.length) return [`${event.title} am ${rangeLabel(range)} liegt in keinem ${cycleName}. Erweitere einen Zyklus bis zum Termin.`];
    if (occupied.length > 1) {
      const names = occupied.map(({ title }) => `„${title || cycleName}“`).join(", ");
      return [`${event.title} (${rangeLabel(range)}) fällt in mehrere Zyklen (${names}). Verschiebe die Grenzen so, dass der gesamte Termin in einem Zyklus liegt.`];
    }
    return uncovered.length ? [`Für ${event.title} fehlen ${uncovered.map(rangeLabel).join(", ")} im Zyklus „${occupied[0]!.title || cycleName}“. Ziehe seine Grenze über den gesamten Termin.`] : [];
  });
  const index = rows.findIndex(({ id }) => id === selected);
  const current = rows[index];
  const next = rows[index + 1];
  const blocksExistingPlans = meso?.children.some((child) => {
    const parent = macros.find(({ id }) => id === child.parentId);
    if (!child.plan.start || !child.plan.end) return !parent;
    return !macros.some((phase) => phase.start <= dayValue(child.plan.start) && dayValue(child.plan.end) <= phase.end);
  });
  const undated = meso?.existing.filter(({ plan }) => !calendarRange(plan));
  const invalidExisting = meso?.existing.some(({ id, plan }) => calendarRange(plan) &&
    !macros.some((row) => row.id === id)) && macros.every((row) => row.proposed) && !history.length;
  const days = frame.end - frame.start + 1;
  const weeks = timelineWeeks(frame);
  const monthTicks = [];
  const cursor = new Date(frame.start * 86400000);
  cursor.setUTCDate(1);
  while (Math.floor(cursor.getTime() / 86400000) <= frame.end) {
    const start = Math.max(frame.start, cursor.getTime() / 86400000);
    const title = months.format(cursor);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
    monthTicks.push({ title, start, end: Math.min(frame.end, cursor.getTime() / 86400000 - 1) });
  }
  const position = (range: DateRange) => {
    const { left, width } = timelinePosition(range, frame);
    return { left: left + "%", width: width + "%" };
  };
  const change = (value: Macro[]) => {
    if (value === macros) return;
    setHistory((previous) => [...previous.slice(-29), macros]);
    setMacros(value);
  };
  const select = (id: string) => { setSelected(id); setSplitDay(""); };
  const begin = (event: PointerEvent<HTMLButtonElement>, row: Macro, mode: Move) => {
    if (event.button !== 0 || !axis.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    select(row.id);
    drag.current = { index: macros.indexOf(row), x: event.clientX, width: axis.current.clientWidth, pointer: event.pointerId, mode };
  };
  function dragged(event: PointerEvent<HTMLButtonElement>) {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) return;
    const delta = (event.clientX - active.x) * days / active.width;
    return moveMacroByWeek(macros, frame, active.index, active.mode, delta);
  }
  const pointer = (row: Macro, mode: Move) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => begin(event, row, mode),
    onPointerMove: (event: PointerEvent<HTMLButtonElement>) => { const result = dragged(event); if (result) setPreview(result); },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      const result = dragged(event);
      if (result) change(result);
      drag.current = null;
      setPreview(null);
    },
    onLostPointerCapture: () => { drag.current = null; setPreview(null); },
  });
  const save = () => {
    if (blocksExistingPlans || invalidExisting) return;
    const rootPlan = meso ? plan : { ...plan, seasonHighlights: events };
    const subplans: PlanNode[] = macros.map(({ id, title, start, end, phase, proposed }) => {
      const range = { start: isoDay(start), end: isoDay(end) };
      const highlights = events.filter((event) => isTarget(event) && event.start >= range.start && (event.end || event.start) <= range.end);
      if (meso) {
        const previous = meso.existing.find((node) => node.id === id)?.plan;
        const { seasonHighlights: _highlights, ...base } = previous ?? proposed ?? emptyPlan;
        return { id, parentId: "root", plan: {
          ...base, ...range, kind: "Mesoplan", title: title.trim() || cycleName, group: plan.group,
          dates: previous?.dates ?? eventsForPeriod(plan.dates, range.start, range.end).map(({ line }) => line).join("\n"),
          ...(phase ? { mesoPhase: phase } : {}),
          ...(phase === "Wettkampf" && highlights.length ? { seasonHighlights: highlights } : {}),
        } };
      }
      return { id, parentId: "root", plan: {
        ...emptyPlan, ...range, kind: "Makrozyklus" as const, title: title.trim() || "Makrozyklus",
        group: plan.group, constraints: plan.constraints,
        dates: eventsForPeriod(plan.dates, range.start, range.end).map(({ line }) => line).join("\n"),
        ...(highlights.length ? { seasonHighlights: highlights } : {}),
      } };
    });
    onCreate({ rootPlan, subplans: [...subplans, ...(undated ?? [])], activeNodeId: "root" });
  };
  return <CreationDialog wide title={cyclePlural + " planen"} context={plan.title + " · " + periodLabel(plan)} onCancel={onCancel}>
    {typeof document !== "undefined" && createPortal(<div className="coach-app coach-macro-print-only">
      <article className="coach-paper coach-print-timeline">
        <header><h2>{plan.title || cyclePlural}</h2><p>{cyclePlural} · Entwurf · {periodLabel(plan)}</p></header>
        <h3>Zeitachse</h3>
        <div className="coach-timeline">
          <div className="coach-timeline-axis">{monthTicks.map((month) => <span key={month.start} style={position(month)}>{month.title}</span>)}</div>
          {rows.map((row) => <div className="coach-timeline-row" key={row.id}><span><strong>{row.title || cycleName}</strong><small>{rangeLabel(row)}</small></span>
            <span className="coach-timeline-track"><i style={position(row)} /></span></div>)}
        </div>
        {events.length > 0 && <section><h3>Termine</h3><ul>{events.map((event, index) => <li key={index}>{event.title}{event.start ? " · " + periodLabel({ start: event.start, end: event.end || event.start }) : " · Datum offen"}</li>)}</ul></section>}
      </article>
    </div>, document.body)}
    <div className="coach-dialog-body coach-stack">
      <div className="coach-actions coach-macro-toolbar">
        <button type="button" className="coach-button" onClick={() => change(propose())}>{meso ? "Mesophasen vorschlagen" : "Makros aus Highlights vorschlagen"}</button>
        <button type="button" className="coach-button" onClick={() => window.print()}><Printer size={16} /> Entwurf drucken</button>
        <button type="button" className="coach-link-action" disabled={!history.length} onClick={() => {
          const previous = history.at(-1);
          if (previous) { setMacros(previous); setHistory(history.slice(0, -1)); }
        }}><Undo2 size={16} /> Rückgängig</button>
      </div>
      <div className="coach-macro-scroll" tabIndex={0} role="region" aria-label="Zeitachse">
        <div className="coach-macro-axis" ref={axis} style={{ minWidth: Math.max(520, weeks.length * 20) }}>
          <div className="coach-macro-months">{monthTicks.map((month) =>
            <span key={month.start} style={position(month)}>{month.title}</span>)}</div>
          <div className="coach-macro-weeks" aria-label="Kalenderwochen">{weeks.map((week) =>
            <span key={week.start} style={position(week)} title={"KW " + week.number + " · " + rangeLabel(week)}>{week.number}</span>)}</div>
          <div className="coach-macro-grid" aria-hidden="true">
            {weeks.slice(1).map((week) => <i key={week.start} style={position(week)} />)}
            {monthTicks.slice(1).map((month) => <i key={month.start} className="month" style={position(month)} />)}
          </div>
          {Object.entries(labels).map(([type, label]) => {
            const markers = events.flatMap((event, eventIndex) => {
              const range = eventType(event) === type && calendarRange({ start: event.start, end: event.end || event.start });
              const visible = range && clipRange(range, frame);
              return visible ? [{ event, eventIndex, visible }] : [];
            }).sort((a, b) => a.visible.start - b.visible.start);
            if (!markers.length) return null;
            // Keep overlapping dates and nearby labels separately selectable.
            const lanes: number[] = [];
            const placed = markers.map((marker) => {
              let lane = lanes.findIndex((end) => end < marker.visible.start);
              if (lane < 0) lane = lanes.length;
              lanes[lane] = Math.max(marker.visible.end, marker.visible.start + Math.ceil(days / 9));
              return { ...marker, lane };
            });
            return <div key={type} className={"coach-macro-markers is-" + type}>
              <small>{label}</small>
              <div className="coach-macro-track" style={{ height: lanes.length * 30 }}>
                {placed.map(({ event, eventIndex, visible, lane }) => <button key={eventIndex} type="button"
                  className={visible.start > frame.end - days / 9 ? "coach-macro-marker align-end" : "coach-macro-marker"} style={{ ...position(visible), top: lane * 30 }}
                  title={event.title + " · " + rangeLabel(visible)}
                  tabIndex={meso ? -1 : undefined}
                  onClick={meso ? undefined : () => { setEditingEvent(eventIndex); setMarkerType(eventType(event)); }}>
                  <span>{event.title}</span>
                </button>)}
              </div>
            </div>;
          })}
          <div className="coach-macro-track coach-macro-blocks" aria-label={cyclePlural}>
            {gaps.map((gap) => <button key={gap.start} type="button" className="coach-macro-gap" style={position(gap)}
              title={"Lücke füllen · " + rangeLabel(gap)} aria-label={"Lücke füllen · " + rangeLabel(gap)}
              onClick={() => {
                const added = { ...gap, id: newPlanId(), title: "Neuer " + cycleName };
                change([...macros, added].sort((a, b) => a.start - b.start)); select(added.id);
              }} />)}
            {rows.map((row) => <div key={row.id} className="coach-macro-block" data-selected={row.id === selected} style={position(row)}>
              <button type="button" className="coach-macro-title" {...pointer(row, "move")} aria-pressed={row.id === selected}
                onClick={() => select(row.id)} title={row.title + " · " + rangeLabel(row)}>{row.title || cycleName}</button>
              {row.id === selected && (["start", "end"] as const).map((edge) => <button key={edge} type="button"
                className={"coach-macro-handle " + edge} tabIndex={-1} aria-label={edge === "start" ? "Start ziehen" : "Ende ziehen"}
                {...pointer(row, edge)} />)}
            </div>)}
          </div>
        </div>
      </div>
      {!meso && <div className="coach-actions">
        {(["highlight", "competition", "period"] as const).map((type, i) => <button key={type} type="button" className="coach-button"
          onClick={() => { setEditingEvent(null); setMarkerType(markerType === type && editingEvent === null ? null : type); }}>
          <Plus size={15} />{["Highlight", "Wettkampf", "Zeitraum"][i]}
        </button>)}
      </div>
      }
      {!meso && events.some((event) => !calendarRange({ start: event.start, end: event.end || event.start }) ||
        !clipRange({ start: dayValue(event.start), end: dayValue(event.end || event.start) }, frame)) &&
        <div className="coach-actions">
          <small>Außerhalb der Achse</small>
          {events.map((event, eventIndex) => {
            const range = calendarRange({ start: event.start, end: event.end || event.start });
            return range && clipRange(range, frame) ? null : <button key={eventIndex} type="button" className="coach-link-action"
              onClick={meso ? undefined : () => { setEditingEvent(eventIndex); setMarkerType(eventType(event)); }}>{event.title}</button>;
          })}
        </div>}
      {markerType && <MarkerEditor key={markerType + editingEvent} type={markerType} frame={frame} event={editingEvent === null ? undefined : events[editingEvent]}
        onClose={() => setMarkerType(null)} onSave={(value) => {
          setEvents(editingEvent === null ? [...events, value!] : events.flatMap((item, i) => i !== editingEvent ? [item] : value ? [value] : []));
          setMarkerType(null);
        }} />}
      {highlightWarnings.map((warning, index) =>
        <p key={index} className="coach-macro-warning" role="status">{warning}</p>)}
      {gaps.length > 0 && <p className="coach-macro-warning" role="status">{gaps.length === 1 ? "Lücke" : gaps.length + " Lücken"} · {gaps.map(rangeLabel).join(" · ")}</p>}
      <div className="coach-stack coach-macro-settings">
        <label className="coach-field" htmlFor={selectId}>{cycleName}
          <select id={selectId} value={current?.id ?? ""} onChange={(event) => select(event.target.value)}>
            <option value="">Zyklus auswählen</option>
            {rows.map((row) => <option key={row.id} value={row.id}>{row.title || cycleName} · {rangeLabel(row)}</option>)}
          </select>
        </label>
        {current && <>
          <div className="coach-macro-fields">
            <Field label="Name" value={current.title} onChange={(title) =>
              setMacros(macros.map((row) => row.id === current.id ? { ...row, title } : row))} />
            <Field label="Start" type="date" value={isoDay(current.start)} onChange={(value) =>
              change(moveMacro(macros, frame, index, "start", dayValue(value) - current.start))} />
            <Field label="Ende" type="date" value={isoDay(current.end)} onChange={(value) =>
              change(moveMacro(macros, frame, index, "end", dayValue(value) - current.end))} />
          </div>
          {meso && <label className="coach-field">Phase
            <select aria-label="Phase" value={current.phase ?? ""} onChange={(event) => {
              const phase = event.target.value as MesoPhase;
              change(macros.map((row) => row.id === current.id ? { ...row, phase, title: row.title === row.phase ? phase : row.title } : row));
            }}><option value="" disabled>Phase auswählen</option>{mesoPhases.map((phase) =>
              <option key={phase} value={phase}>{phase}</option>)}</select>
          </label>}
          <div className="coach-actions">
            {current.start < current.end && <button type="button" className="coach-button" onClick={() =>
              setSplitDay(splitDay ? "" : isoDay(nearbyMonday(Math.ceil((current.start + current.end) / 2), current.start + 1, current.end)))}>Teilen</button>}
            {next && <button type="button" className="coach-button" onClick={() => change(
              macros.flatMap((row, i) => i === index ? [{ ...row, end: next.end }] : i === index + 1 ? [] : [row])
            )}>Mit nächstem Zyklus verbinden</button>}
            <button type="button" className="coach-link-action" onClick={() => { change(macros.filter(({ id }) => id !== current.id)); select(""); }}>Entfernen</button>
          </div>
          {splitDay && <div className="coach-actions">
            <Field label="Erster Tag des neuen Zyklus" type="date" value={splitDay} onChange={setSplitDay} />
            <button type="button" className="coach-button" disabled={!(current.start < dayValue(splitDay) && dayValue(splitDay) <= current.end)}
              onClick={() => {
                const start = dayValue(splitDay);
                const newMacro = { ...current, id: newPlanId(), start, title: "Neuer " + cycleName };
                change(macros.flatMap((row) => row.id === current.id ? [{ ...row, end: start - 1 }, newMacro] : [row]));
                select(newMacro.id);
              }}>Teilung übernehmen</button>
          </div>}
        </>}
      </div>
    </div>
    <div className="coach-dialog-actions coach-actions">
      {blocksExistingPlans && <p role="status" className="coach-error">Mindestens eine bestehende Trainingswoche würde geteilt oder herausfallen. Verschiebe die Grenze so, dass die Woche in eine Mesophase passt.</p>}
      {invalidExisting && <p role="status" className="coach-error">Bestehende Mesozyklen liegen außerhalb des Zeitraums oder überlappen sich. Korrigiere ihre Daten oder erstelle bewusst einen neuen Vorschlag.</p>}
      <button type="button" className="coach-button coach-button-primary" disabled={Boolean(blocksExistingPlans || invalidExisting)} onClick={save}>{asCopy ? "Als Kopie speichern" : "Planung übernehmen"}</button>
      {asCopy && <small>Die Kopie enthält die Saison und ihre Makrozyklen.</small>}
    </div>
  </CreationDialog>;
}

function MarkerEditor({ type, frame, event, onSave, onClose }: {
  type: MarkerType; frame: DateRange; event?: SeasonHighlight | undefined;
  onSave: (event?: SeasonHighlight) => void; onClose: () => void;
}) {
  const label = { highlight: "Highlight", competition: "Wettkampf", period: "Zeitraum" }[type];
  const [title, setTitle] = useState(event?.title ?? "");
  const [start, setStart] = useState(event?.start ?? "");
  const [end, setEnd] = useState(event?.end ?? "");
  const range = calendarRange({ start, end: end || start });
  return <form className="coach-stack coach-macro-settings" onSubmit={(submit) => {
    submit.preventDefault();
    if (range && clipRange(range, frame) && range.start >= frame.start && range.end <= frame.end) {
      onSave({ title: title.trim() || label, start, end, category: type === "highlight" ? "target" : type === "competition" ? "competition" : "note",
        ...(event?.taperWeeks ? { taperWeeks: event.taperWeeks } : {}),
        blocked: event?.blocked ?? (event ? event.category !== "note" : type === "highlight"),
        ...(event?.source && event.start === start && event.end === end && event.title === title.trim() ? { source: event.source } : {}),
      });
    }
  }}>
    <div className="coach-section-heading"><h3>{label} {event ? "bearbeiten" : "eintragen"}</h3>
      <button type="button" className="coach-icon-button" onClick={onClose} aria-label="Eingabe schließen"><X size={16} /></button>
    </div>
    <div className="coach-macro-fields">
      <Field label="Name (optional)" value={title} onChange={setTitle} />
      <Field label={type === "period" ? "Von" : "Datum"} value={start} onChange={setStart} type="date" />
      {(type === "period" || end || event?.end) && <Field label="Bis (optional)" value={end} onChange={setEnd} type="date" />}
    </div>
    <div className="coach-actions">
      <button className="coach-button coach-button-primary" disabled={!range || range.start < frame.start || range.end > frame.end}>{label} speichern</button>
      {event && <button className="coach-link-action" type="button" onClick={() => onSave()}>Termin entfernen</button>}
      {start && (!range || range.start < frame.start || range.end > frame.end) && <small>Wähle einen gültigen Zeitraum innerhalb der Saison.</small>}
    </div>
  </form>;
}
