import { useState } from "react";
import { Plus, X } from "lucide-react";
import { CreationDialog, Field } from "./CreationDialog";
import { inheritedPlanWeek } from "./planWeek";
import { slotTrainingType } from "./planning";
import type { PlanWeekEntry, SeasonPlan, TrainingType, WorkspaceSnapshot } from "./planning";
import { minuteValue, timeLabel } from "./weekCalendar";
import { TrainingTypeField, TrainingTypePill } from "./TrainingType";

const weekdays = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
type Row = { key: number; weekday: number; activity: string; trainingType: TrainingType; time: string; duration: string };

export function PlanWeekDialog({ workspace, plan, scopeId, onSave, onClose }: {
  workspace: WorkspaceSnapshot; plan: SeasonPlan; scopeId: string;
  onSave: (entries: PlanWeekEntry[] | undefined) => void; onClose: () => void;
}) {
  const inherited = inheritedPlanWeek(workspace, scopeId);
  const initial = plan.planWeek ?? inherited?.entries ?? [];
  const [own, setOwn] = useState(plan.planWeek !== undefined || scopeId === "root");
  const [rows, setRows] = useState<Row[]>(() => initial.map(({ weekday, slot }, key) => ({
    key, weekday, activity: slot.activity, trainingType: slotTrainingType(slot), time: slot.minute === undefined ? "" : timeLabel(slot.minute), duration: slot.duration?.toString() ?? "",
  })));
  const [key, setKey] = useState(initial.length);
  const change = (id: number, patch: Partial<Row>) => setRows((current) => current.map((row) => row.key === id ? { ...row, ...patch } : row));
  const invalid = own && rows.some(({ activity, time, duration }) => {
    const minute = minuteValue(time);
    const length = duration ? Number(duration) : undefined;
    return !activity.trim() || Boolean(time && minute === undefined) ||
      (length !== undefined && (!Number.isInteger(length) || length < 1 || length + (minute ?? 0) > 1440));
  });
  const save = () => {
    if (invalid) return;
    if (!own) { onSave(undefined); return; }
    onSave(rows.map(({ weekday, activity, trainingType, time, duration }) => {
      const minute = minuteValue(time);
      return {
        weekday, slot: { activity: activity.trim(), trainingType, ...(minute === undefined ? {} : { minute }), ...(duration ? { duration: Number(duration) } : {}) },
      };
    }).sort((a, b) => a.weekday - b.weekday || (a.slot.minute ?? -1) - (b.slot.minute ?? -1)));
  };
  return <CreationDialog wide title="Planwoche" context={plan.title} onCancel={onClose}>
    <form className="coach-dialog-form" onSubmit={(event) => { event.preventDefault(); save(); }}>
      <div className="coach-dialog-body coach-stack">
        {scopeId !== "root" && <div className="coach-actions">
          <button type="button" className="coach-button" aria-pressed={!own} onClick={() => setOwn(false)}>Übergeordnete Planwoche nutzen</button>
          <button type="button" className="coach-button" aria-pressed={own} onClick={() => setOwn(true)}>Eigene Planwoche</button>
        </div>}
        {!own ? <>
          <p>{inherited ? "Übernommen aus „" + inherited.plan.title + "“" : "In den übergeordneten Plänen ist keine Planwoche hinterlegt."}</p>
          {(inherited?.entries.length ?? 0) > 0 && <ul className="coach-plan-week-summary">{inherited!.entries.map(({ weekday, slot }, index) =>
            <li key={index}><strong>{weekdays[weekday]}</strong> · {slot.activity} <TrainingTypePill value={slotTrainingType(slot)} />
              {slot.minute !== undefined && " · " + timeLabel(slot.minute)}
              {slot.duration !== undefined && " · " + slot.duration + " min"}</li>)}</ul>}
        </> : <>
          {rows.map((row) => <div key={row.key} className="coach-plan-week-row">
            <label className="coach-field">Tag<select value={row.weekday} onChange={(event) => change(row.key, { weekday: Number(event.target.value) })}>
              {weekdays.map((day, index) => <option key={day} value={index}>{day}</option>)}
            </select></label>
            <Field label="Titel/Ort" value={row.activity} onChange={(activity) => change(row.key, { activity })} />
            <TrainingTypeField value={row.trainingType} onChange={(trainingType) => change(row.key, { trainingType })} />
            <Field label="Uhrzeit" type="time" value={row.time} onChange={(time) => change(row.key, { time })} />
            <Field label="Dauer in Minuten" type="number" value={row.duration} onChange={(duration) => change(row.key, { duration })} />
            <button type="button" className="coach-icon-button" aria-label="Eintrag entfernen" onClick={() => setRows((current) => current.filter(({ key }) => key !== row.key))}><X size={17} /></button>
          </div>)}
          <div className="coach-actions"><button type="button" className="coach-button" onClick={() => {
            setRows((current) => [...current, { key, weekday: 0, activity: "", trainingType: "swim", time: "", duration: "" }]);
            setKey(key + 1);
          }}><Plus size={16} /> Eintrag hinzufügen</button></div>
          {scopeId !== "root" && !rows.length && <small>Eine leere eigene Planwoche pausiert die Vorgaben der übergeordneten Ebene.</small>}
        </>}
      </div>
      <div className="coach-dialog-actions coach-actions">
        <button className="coach-button coach-button-primary" disabled={invalid}>Planwoche speichern</button>
      </div>
    </form>
  </CreationDialog>;
}
