import { useState } from "react";
import { ChevronLeft, ChevronRight, Flag, Plus } from "lucide-react";
import { calendarEvents, calendarRange, clipRange, orderedPlans, rangeScale, timelinePosition, unitDate } from "./calendar";
import type { DateRange } from "./calendar";
import { highlightLine, isTarget, dateLabel, isoDay, periodIssue, periodLabel, planKindLabels } from "./planning";
import type { PlanNode, SeasonPlan } from "./planning";

const title = (plan: SeasonPlan) => plan.title.trim() || planKindLabels[plan.kind];
const dayHeading = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const position = (range: DateRange, frame: DateRange) => {
  const { left, width } = timelinePosition(range, frame);
  return { left: `${left}%`, width: `${width}%` };
};

function EventsList({ events, highlights }: { events: ReturnType<typeof calendarEvents>; highlights?: Set<string> }) {
  if (!events.length) return null;
  const groups = [
    { title: "Saisonhighlights", items: events.filter((event) => event.visible && highlights?.has(event.line)) },
    { title: "Termine", items: events.filter((event) => event.visible && !highlights?.has(event.line)) },
    { title: "Termine ohne Datum", items: events.filter((event) => !event.range) },
    { title: "Termine außerhalb der Kalenderansicht", items: events.filter((event) => event.range && !event.visible) },
  ];
  return <div className="coach-calendar-events">
    {groups.filter(({ items }) => items.length).map(({ title, items }) => <section key={title}>
      <h4>{title}</h4>
      <ul>{items.map(({ line }) => <li key={line}><Flag size={14} aria-hidden="true" />{line}</li>)}</ul>
    </section>)}
  </div>;
}

function ChildLinks({ nodes, parent, onSelect }: { nodes: PlanNode[]; parent: SeasonPlan; onSelect: (id: string) => void }) {
  return <ul className="coach-child-list">{nodes.map(({ id, plan }) => <li key={id}><button onClick={() => onSelect(id)}>
    <strong>{title(plan)}</strong>
    <small>{periodLabel(plan)}{periodIssue(plan, parent) ? " · Zeitraum prüfen" : ""}</small>
  </button></li>)}</ul>;
}

const daysPerPage = 7;

function MicroCalendar({ frame, events, plan, children, onSelect, onAdd, readOnly }: {
  frame: DateRange; events: ReturnType<typeof calendarEvents>; plan: SeasonPlan; children: PlanNode[];
  onSelect: (id: string) => void; onAdd: (date: string) => void;
  readOnly?: boolean;
}) {
  const [offset, setOffset] = useState(0);
  const first = Math.min(frame.start + offset, frame.end);
  const last = readOnly ? frame.end : Math.min(first + daysPerPage - 1, frame.end);
  const days = Array.from({ length: last - first + 1 }, (_, index) => first + index);
  const units = orderedPlans(children).map((node) => ({ node, day: unitDate(node.plan) }));
  const withoutSlot = units.filter(({ day }) => !Number.isFinite(day) || day < frame.start || day > frame.end).map(({ node }) => node);
  return <>
    {frame.end - frame.start >= daysPerPage && <div className="coach-section-heading">
      <strong>{dateLabel(isoDay(first))} – {dateLabel(isoDay(last))}</strong>
      {!readOnly && <div className="coach-actions">
        <button className="coach-icon-button" aria-label="Vorige Tage" disabled={first === frame.start} onClick={() => setOffset(Math.max(0, offset - daysPerPage))}><ChevronLeft size={17} /></button>
        <button className="coach-icon-button" aria-label="Weitere Tage" disabled={last === frame.end} onClick={() => setOffset(offset + daysPerPage)}><ChevronRight size={17} /></button>
      </div>}
    </div>}
    <ol className="coach-micro-calendar" style={{ "--calendar-days": days.length } as React.CSSProperties}>{days.map((day) => {
      const date = isoDay(day);
      const label = dayHeading.format(new Date(`${date}T00:00:00Z`));
      const items = units.filter((unit) => unit.day === day);
      return <li key={date}>
        <div className="coach-calendar-day-heading">
          <time dateTime={date}>{label}</time>
          {!readOnly && <button className="coach-icon-button" aria-label={`Einheit am ${dateLabel(date)} anlegen`} onClick={() => onAdd(date)}><Plus size={16} /></button>}
        </div>
        {events.filter(({ visible }) => visible && day >= visible.start && day <= visible.end).map(({ line }) =>
          <p className="coach-day-event" key={line}><Flag size={14} aria-hidden="true" />{line}</p>)}
        {items.length > 0 ? <ChildLinks nodes={items.map(({ node }) => node)} parent={plan} onSelect={onSelect} /> : <small>Keine Einheit</small>}
      </li>;
    })}</ol>
    {withoutSlot.length > 0 && <div className="coach-stack"><h4>Einheiten ohne Kalendertag</h4><ChildLinks nodes={withoutSlot} parent={plan} onSelect={onSelect} /></div>}
    <EventsList events={events.filter(({ visible }) => !visible)} />
  </>;
}

export default function CoachCalendar({ plan, children, ownDates, nearbyDates, onSelect, onAdd, readOnly = false }: {
  plan: SeasonPlan; children: PlanNode[]; ownDates: string[]; nearbyDates: string[];
  onSelect: (id: string) => void; onAdd: (date: string) => void;
  readOnly?: boolean;
}) {
  const frame = calendarRange(plan);
  const highlights = new Set(plan.seasonHighlights?.filter(isTarget).map(highlightLine));
  const visibleEvents = calendarEvents([...ownDates, ...nearbyDates], frame).filter(({ visible }) => visible);
  const events = [...visibleEvents, ...calendarEvents(ownDates, frame).filter(({ visible }) => !visible)];
  const scheduled = orderedPlans(children).map((node) => {
    const range = calendarRange(node.plan);
    return { node, visible: frame && range ? clipRange(range, frame) : null };
  });
  const undated = scheduled.filter(({ visible }) => !visible).map(({ node }) => node);
  if (!frame) {
    return <>
      <p className="coach-muted">Mit Start und Ende wird die Zeitachse sichtbar.</p>
      <ChildLinks nodes={orderedPlans(children)} parent={plan} onSelect={onSelect} />
      <EventsList events={events} highlights={highlights} />
    </>;
  }
  if (plan.kind === "Mikrozyklus") {
    return <MicroCalendar key={`${frame.start}:${frame.end}`} frame={frame} events={events} plan={plan} children={children} onSelect={onSelect} onAdd={onAdd} readOnly={readOnly} />;
  }
  return <>
    <div className="coach-timeline">
      <div className="coach-timeline-axis">
        {rangeScale(frame).map((marker) => <span key={marker.key} style={position(marker.range, frame)}>{marker.label}</span>)}
        {visibleEvents.map(({ line, visible }) => <i key={line} style={position(visible!, frame)} title={line} />)}
      </div>
      {scheduled.flatMap(({ node, visible }) => visible ? [<button className="coach-timeline-row" key={node.id} onClick={() => onSelect(node.id)}>
        <span><strong>{title(node.plan)}</strong><small>{periodLabel(node.plan)}{periodIssue(node.plan, plan) ? " · Zeitraum prüfen" : ""}</small></span>
        <span className="coach-timeline-track" aria-hidden="true"><i style={position(visible, frame)} /></span>
      </button>] : [])}
      {children.length === 0 && <p className="coach-muted">Für diesen Zeitraum sind noch keine Unterpläne angelegt.</p>}
    </div>
    {undated.length > 0 && <div className="coach-stack"><h4>Unterpläne ohne Platz im Kalender</h4><ChildLinks nodes={undated} parent={plan} onSelect={onSelect} /></div>}
    <EventsList events={events} highlights={highlights} />
  </>;
}
