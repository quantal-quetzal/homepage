import { useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { createPortal } from "react-dom";
import { Clock, FileText, Plus } from "lucide-react";
import { CreationDialog, Field } from "./CreationDialog";
import { dayValue, dateLabel, isoDay, slotTrainingType, trainingTypeLabels, trainingTypeOf } from "./planning";
import type { PlanNode, SeasonPlan, SessionSlot, WorkspaceSnapshot } from "./planning";
import type { DateRange } from "./calendar";
import { arrangeTimedSessions, saveCalendarSession, scheduleIssue, snapMinutes, timeLabel, visibleDuration } from "./weekCalendar";
import { TrainingTypeField } from "./TrainingType";

const heading = new Intl.DateTimeFormat("de-DE", { weekday: "short", day: "numeric", month: "numeric", timeZone: "UTC" });
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
type CalendarEvent = { first: number; last: number; line: string };
type Draft = { date: string; slot: SessionSlot; node?: PlanNode };
type Drag = { node: PlanNode; mode: "move" | "resize"; x: number; y: number; id: number };

export function WeekCalendar({ workspace, scope, scopeId, week, today, sessions, undated, events, canAdd, onSave, onSelect, onDelete, readOnly = false }: {
  workspace: WorkspaceSnapshot; scope: SeasonPlan; scopeId: string; week: DateRange; today: number; sessions: PlanNode[]; undated: PlanNode[]; events: CalendarEvent[]; canAdd: boolean;
  onSave: (snapshot: WorkspaceSnapshot, open: boolean) => void;
  onSelect: (id: string) => void; onDelete: (node: PlanNode) => void;
  readOnly?: boolean;
}) {
  const [editor, setEditor] = useState<Draft | null>(null);
  const [preview, setPreview] = useState<Draft | null>(null);
  const [status, setStatus] = useState("");
  const [menu, setMenu] = useState<{ node: PlanNode; anchor: HTMLButtonElement; left: number; top: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  useEffect(() => {
    if (!menu) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node) && !menu.anchor.contains(event.target as Node)) setMenu(null);
    };
    const dismiss = () => setMenu(null);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", dismiss);
    document.addEventListener("scroll", dismiss, true);
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    return () => { document.removeEventListener("pointerdown", outside); window.removeEventListener("resize", dismiss); document.removeEventListener("scroll", dismiss, true); };
  }, [menu]);
  const drag = useRef<Drag | null>(null);
  const ignoreClick = useRef(false);
  const tracks = useRef<HTMLDivElement>(null);
  const untimed = useRef<HTMLDivElement>(null);
  const storedTimed = arrangeTimedSessions(sessions);
  const firstHour = Math.min(7, ...storedTimed.map(({ start }) => Math.floor(start / 60)));
  const lastHour = Math.max(21, ...storedTimed.map(({ end }) => Math.ceil(end / 60)));
  const startMinute = firstHour * 60;
  const endMinute = lastHour * 60;
  const span = endMinute - startMinute;
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, index) => firstHour + index);
  const days = Array.from({ length: 7 }, (_, index) => week.start + index);
  const byDay = (day: number) => sessions.filter(({ plan }) => dayValue(plan.start || plan.end) === day);
  const ghost = preview?.node;
  const ghostCard = (day: number, timed: boolean) => {
    if (!ghost || !preview || preview.date !== isoDay(day) || (preview.slot.minute !== undefined) !== timed) return null;
    const minute = preview.slot.minute ?? startMinute;
    return <div className={timed ? "coach-slot coach-slot-ghost is-timed" : "coach-slot coach-slot-ghost"} style={timed ? {
      top: ((minute - startMinute) / span * 100) + "%", height: (visibleDuration(preview.slot) / span * 100) + "%",
    } : undefined} aria-hidden="true">
      {timed && <small>{timeLabel(minute)} · {visibleDuration(preview.slot)} min</small>}
      <strong>{ghost.plan.title}</strong>
    </div>;
  };
  const newEntry = (date: string, minute?: number) => {
    setStatus("");
    setEditor({ date, slot: { activity: "", ...(minute === undefined ? {} : { minute, duration: Math.min(60, 1440 - minute) }) } });
  };
  const submit = (draft: Draft, title: string, open: boolean) => {
    try {
      const updated = saveCalendarSession(workspace, draft.date, draft.slot, title, draft.node, scopeId);
      if (!updated) { setStatus(scheduleIssue(workspace, draft.date, scope)); return false; }
      setEditor(null);
      setStatus(open ? "" : draft.node ? "Einheit aktualisiert." : "Einheit eingetragen.");
      onSave(updated, open);
      return true;
    } catch {
      setStatus("Die Einheit konnte nicht zugeordnet werden. Prüfe den Termin.");
      return false;
    }
  };
  const begin = (event: PointerEvent<HTMLButtonElement>, node: PlanNode, mode: Drag["mode"]) => {
    if (event.button !== 0 || !tracks.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    ignoreClick.current = false;
    drag.current = { node: sessions.find((session) => session.id === node.id) ?? node, mode, x: event.clientX, y: event.clientY, id: event.pointerId };
  };
  const calculate = (event: PointerEvent<HTMLButtonElement>) => {
    const active = drag.current;
    const rect = tracks.current?.getBoundingClientRect();
    if (!active || active.id !== event.pointerId || !rect ||
        Math.hypot(event.clientX - active.x, event.clientY - active.y) < 6) return null;
    const { node, mode } = active;
    const original = node.plan.slot ?? { activity: "" };
    const { minute, ...untimedSlot } = original;
    const delta = (event.clientY - active.y) * span / rect.height;
    if (mode === "resize" && minute !== undefined) {
      return {
        node, date: node.plan.start || node.plan.end,
        slot: { ...original, duration: clamp(snapMinutes(visibleDuration(original) + delta), Math.min(15, 1440 - minute), 1440 - minute) },
      };
    }
    const header = untimed.current?.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX >= rect.right || event.clientY > rect.bottom ||
        (header && event.clientY < header.top)) return null;
    const column = clamp(Math.floor((event.clientX - rect.left) * 7 / rect.width), 0, 6);
    const date = isoDay(week.start + column);
    if (scheduleIssue(workspace, date, scope)) return null;
    if (event.clientY < rect.top) return { node, date, slot: untimedSlot };
    const duration = original.duration ?? 60;
    const requested = minute === undefined ? startMinute + (event.clientY - rect.top) * span / rect.height : minute + delta;
    return {
      node, date,
      slot: { ...original, minute: clamp(snapMinutes(requested), startMinute, Math.max(startMinute, endMinute - duration)), duration: Math.min(duration, span) },
    };
  };
  const pointer = (node: PlanNode, mode: Drag["mode"]) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => begin(event, node, mode),
    onPointerMove: (event: PointerEvent<HTMLButtonElement>) => {
      const result = calculate(event);
      if (result) ignoreClick.current = true;
      if (drag.current?.id === event.pointerId) setPreview(result);
    },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      const result = calculate(event);
      const active = drag.current;
      if (result || (active && Math.hypot(event.clientX - active.x, event.clientY - active.y) >= 6)) ignoreClick.current = true;
      drag.current = null;
      setPreview(null);
      if (result) submit(result, result.node.plan.title, false);
    },
    onLostPointerCapture: () => { drag.current = null; setPreview(null); },
  });
  const openMenu = (node: PlanNode, anchor: HTMLButtonElement) => {
    if (ignoreClick.current) { ignoreClick.current = false; return; }
    if (menu?.node.id === node.id) { setMenu(null); return; }
    setStatus("");
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(190, window.innerWidth - 16);
    const height = 100;
    setMenu({ node, anchor, left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
      top: rect.bottom + height + 8 <= window.innerHeight ? rect.bottom + 4 : Math.max(8, rect.top - height - 4) });
  };
  const card = (node: PlanNode, style?: CSSProperties) => {
    const { plan } = node;
    const minute = plan.slot?.minute;
    const timed = minute !== undefined;
    const time = timed ? (timeLabel(minute) + (plan.slot?.duration ? "–" + timeLabel(minute + plan.slot.duration) : "")) :
      plan.slot?.duration ? plan.slot.duration + " min" : "";
    return <article key={node.id} className={timed ? "coach-slot is-timed" : "coach-slot"}
      data-preview={preview?.node?.id === node.id || undefined} style={style}>
      <button type="button" className="coach-slot-entry" data-session={node.id} {...(readOnly ? {} : pointer(node, "move"))} onClick={readOnly ? undefined : (event) => openMenu(node, event.currentTarget)}
        tabIndex={readOnly ? -1 : undefined}
        aria-haspopup={readOnly ? undefined : "menu"} aria-expanded={readOnly ? undefined : menu?.node.id === node.id}
        aria-controls={!readOnly && menu?.node.id === node.id ? menuId : undefined}
        aria-label={[plan.title, trainingTypeLabels[trainingTypeOf(plan)], time, plan.trainingText?.trim() && "Mit Ausarbeitung", !readOnly && "Aktionen öffnen"].filter(Boolean).join(" · ")}>
        {time && <small>{time}</small>}
        <span className="coach-slot-title"><strong>{plan.title}</strong>{plan.trainingText?.trim() && <FileText size={13} aria-hidden="true" />}</span>
      </button>
      {timed && !readOnly && <button type="button" tabIndex={-1} className="coach-slot-resize" {...pointer(node, "resize")} aria-label={"Dauer ändern · " + plan.title} />}
    </article>;
  };
  return <>
    <div className="coach-week-calendar-scroll" aria-label="Wochenkalender" role="region" tabIndex={0}>
      <div className="coach-week-calendar">
        <div className="coach-week-headers">
          <span className="coach-week-gutter" aria-hidden="true" />
          {days.map((day) => {
            const date = isoDay(day);
            return <div key={day} className="coach-week-day-label" data-today={day === today || undefined}>
              <time dateTime={date}>{heading.format(new Date(day * 86400000))}</time>
              {canAdd && !scheduleIssue(workspace, date, scope) && <button type="button" onClick={() => newEntry(date)} aria-label={"Einheit am " + dateLabel(date) + " eintragen"}><Plus size={16} /></button>}
            </div>;
          })}
        </div>
        <div className="coach-week-nontimed">
          <div className="coach-week-gutter"><Clock size={15} aria-hidden="true" /><small>Ohne Uhrzeit</small></div>
          <div className="coach-week-untimed" ref={untimed}>
            {days.map((day) => <div key={day} className="coach-week-unscheduled">
              {events.filter(({ first, last }) => first <= day && day <= last).map(({ line }) => <p key={line} className="coach-week-marker">{line}</p>)}
              {byDay(day).filter(({ plan }) => plan.slot?.minute === undefined).map((node) => card(node))}
              {ghostCard(day, false)}
            </div>)}
          </div>
        </div>
        <div className="coach-week-timed" style={{ "--week-hours": lastHour - firstHour } as CSSProperties}>
          <div className="coach-week-clock" aria-hidden="true">{hours.slice(0, -1).map((hour, index) =>
            <span key={hour} style={{ top: (index * 60 / span * 100) + "%" }}>{timeLabel(hour * 60)}</span>)}</div>
          <div className="coach-week-tracks" ref={tracks}>
            {days.map((day) => {
              const date = isoDay(day);
              return <div key={day} className="coach-week-track" data-day={date} data-today={day === today || undefined}>
                {canAdd && !scheduleIssue(workspace, date, scope) && <button type="button" className="coach-week-track-add"
                  aria-label={"Einheit mit Uhrzeit am " + dateLabel(date) + " eintragen"}
                  onClick={(event) => {
                    const rect = event.currentTarget.getBoundingClientRect();
                    const minute = event.detail ? clamp(snapMinutes(startMinute + (event.clientY - rect.top) * span / rect.height), startMinute, endMinute - 15) : startMinute;
                    newEntry(date, minute);
                  }} />}
                {arrangeTimedSessions(byDay(day)).map(({ node, start, end, lane, lanes }) => card(node, {
                  top: ((start - startMinute) / span * 100) + "%", height: ((end - start) / span * 100) + "%",
                  left: (lane / lanes * 100) + "%", width: (100 / lanes) + "%",
                }))}
                {ghostCard(day, true)}
              </div>;
            })}
          </div>
        </div>
      </div>
    </div>
    {!readOnly && undated.length > 0 && <details className="coach-editor"><summary>Einheiten ohne Tag ({undated.length})</summary>
      <div className="coach-actions">{undated.map((node) => <button key={node.id} type="button" className="coach-button"
        aria-haspopup="menu" aria-expanded={menu?.node.id === node.id} aria-controls={menu?.node.id === node.id ? menuId : undefined}
        onClick={(event) => openMenu(node, event.currentTarget)}>{node.plan.title || "Einheit"}</button>)}</div>
    </details>}
    {status && !editor && <small role="status">{status}</small>}
    {editor && <CalendarEntry workspace={workspace} scope={scope} draft={editor} status={status} onClose={() => setEditor(null)}
      onSave={(draft, title, open) => submit(draft, title, open)} />}
    {menu && createPortal(<div ref={menuRef} id={menuId} role="menu" aria-label={`Aktionen für ${menu.node.plan.title || "Einheit"}`}
      className="coach-app coach-calendar-popover" style={{ left: menu.left, top: menu.top }} onKeyDown={(event) => {
        if (event.key === "Escape") { event.preventDefault(); setMenu(null); menu.anchor.focus(); return; }
        if (event.key === "Tab") { setMenu(null); return; }
        if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
          event.preventDefault();
          const buttons = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
          const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
          const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length;
          buttons[next]?.focus();
        }
      }}>
      <button type="button" role="menuitem" onClick={() => { setMenu(null); onSelect(menu.node.id); }}>Details</button>
      <button type="button" role="menuitem" className="is-destructive" onClick={() => { setMenu(null); onDelete(menu.node); }}>Löschen</button>
    </div>, document.body)}
  </>;
}

function CalendarEntry({ workspace, scope, draft, status, onClose, onSave }: {
  workspace: WorkspaceSnapshot; scope: SeasonPlan; draft: Draft; status: string; onClose: () => void;
  onSave: (draft: Draft, title: string, open: boolean) => boolean;
}) {
  const [title, setTitle] = useState(draft.node?.plan.title ?? "");
  const [trainingType, setTrainingType] = useState(slotTrainingType(draft.slot));
  const issue = scheduleIssue(workspace, draft.date, scope);
  const invalid = Boolean(issue || !title.trim());
  const save = (open: boolean) => {
    if (!invalid) onSave({
      ...draft, slot: { ...draft.slot, activity: title.trim(), trainingType },
    }, title, open);
  };
  return <CreationDialog title={draft.node ? "Einheit bearbeiten" : "Einheit eintragen"} onCancel={onClose}>
    <form className="coach-dialog-form" onSubmit={(event) => { event.preventDefault(); save(false); }}>
      <div className="coach-dialog-body coach-stack">
        <div className="coach-fields">
          <Field label="Titel/Ort" value={title} onChange={setTitle} />
          <TrainingTypeField value={trainingType} onChange={setTrainingType} />
        </div>
        {(status || issue) && <p role="status" className="coach-error">{issue || status}</p>}
      </div>
      <div className="coach-dialog-actions coach-actions">
        <button className="coach-button coach-button-primary" disabled={invalid}>Speichern</button>
        <button type="button" className="coach-button" disabled={invalid} onClick={() => save(true)}>
          {draft.node?.plan.trainingText ? "Speichern und Plan öffnen" : "Speichern und ausarbeiten"}
        </button>
      </div>
    </form>
  </CreationDialog>;
}
