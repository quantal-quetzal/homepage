import { useId, useState } from "react";
import { ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { calendarWeek, localDay, planningContext } from "./quickPlanning";
import { acceptsLooseSessions, branchNodes, dayValue, dateLabel, isoDay, isoWeek, trainingTypeOf } from "./planning";
import { applyPlanWeek, missingPlanWeekEntries, planWeekSource } from "./planWeek";
import { WeekCalendar } from "./WeekCalendar";
import { timeLabel } from "./weekCalendar";
import { TrainingTypePill } from "./TrainingType";
import type { PlanNode, SeasonPlan, WorkspaceSnapshot } from "./planning";

export default function WeeklyOverview({ workspace, scopeId, scope, onEditTemplate, onCommit, onSelect, onDelete, offset, setOffset, readOnly = false, embedded = false }: {
  workspace: WorkspaceSnapshot; scopeId: string; scope: SeasonPlan; onEditTemplate: () => void;
  offset: number; setOffset: (offset: number) => void;
  onCommit: (snapshot: WorkspaceSnapshot, single: boolean) => void;
  onSelect: (id: string) => void; onDelete: (node: PlanNode) => void;
  readOnly?: boolean; embedded?: boolean;
}) {
  const today = localDay();
  const headingId = useId();
  const week = calendarWeek(today + offset * 7);
  const [status, setStatus] = useState("");
  const first = scope.start ? calendarWeek(dayValue(scope.start)).start : -Infinity;
  const last = scope.end ? calendarWeek(dayValue(scope.end)).start : Infinity;
  const scoped = scopeId === "root" ? workspace : { ...workspace, subplans: branchNodes(workspace.subplans, scopeId) };
  const context = planningContext(scoped, week, week.start);
  const undated = scoped.subplans.filter(({ plan }) => plan.kind === "Trainingseinheit" && !plan.start && !plan.end);
  const canAdd = acceptsLooseSessions(scope);
  const outside = week.start < first || week.start > last;
  const template = planWeekSource(workspace, scopeId);
  const entries = missingPlanWeekEntries(workspace, scope, scopeId, week.start);
  const source = template?.id === scopeId ? "Eigene Planwoche" : template ? "Planwoche aus „" + template.plan.title + "“" : "Planwoche festlegen";
  const navigate = (next: number) => { setStatus(""); setOffset(next); };
  return <section className={`${embedded ? "" : "coach-panel "}coach-stack coach-week`} aria-labelledby={headingId}>
    <div className="coach-section-heading">
      {embedded ? <h3 id={headingId}>Wochenkalender</h3> : <div>
        <h2 id={headingId}>KW {isoWeek(week.start).week} · {dateLabel(isoDay(week.start))} – {dateLabel(isoDay(week.end))}</h2>
        <p className="coach-muted">{scope.title}</p>
      </div>}
      {!readOnly && <div className="coach-actions">
        <button type="button" className="coach-button" onClick={() => window.print()}><Printer size={16} /> Woche drucken</button>
        {(first !== last || outside) && <>
        <button className="coach-icon-button" aria-label="Vorige Woche" disabled={week.start <= first} onClick={() => navigate(offset - 1)}><ChevronLeft size={17} /></button>
        <button className="coach-button" onClick={() => navigate((Math.min(last, Math.max(first, calendarWeek(today).start)) - calendarWeek(today).start) / 7)}>Aktuelle Woche</button>
        <button className="coach-icon-button" aria-label="Nächste Woche" disabled={week.start >= last} onClick={() => navigate(offset + 1)}><ChevronRight size={17} /></button>
        </>}
      </div>}
    </div>
    {!readOnly && canAdd && <div className="coach-week-template">
      <button type="button" className="coach-link-action" onClick={onEditTemplate}>{source}</button>
      {template?.entries.length ? <button type="button" className="coach-button" disabled={!entries.length || outside} onClick={() => {
        try {
          const updated = applyPlanWeek(workspace, scope, scopeId, week.start);
          const count = updated.subplans.filter(({ plan }) => plan.kind === "Trainingseinheit").length -
            workspace.subplans.filter(({ plan }) => plan.kind === "Trainingseinheit").length;
          onCommit(updated, false);
          setStatus(count === 1 ? "Eine Einheit eingetragen." : count + " Einheiten eingetragen.");
        } catch { setStatus("Die Planwoche konnte nicht übernommen werden. Prüfe die Zuordnung der Termine."); }
      }}>{entries.length ? `${entries.length} ${entries.length === 1 ? "Einheit" : "Einheiten"} aus Planwoche übernehmen` : "Planwoche bereits berücksichtigt"}</button> : null}
      {status && <small role="status">{status}</small>}
    </div>}
    {outside && <p className="coach-muted">Diese Woche liegt außerhalb des ausgewählten Planzeitraums.</p>}
    <WeekCalendar key={scopeId + ":" + week.start} workspace={workspace} scope={scope} scopeId={scopeId} week={week} today={today} sessions={context.sessions}
      undated={undated} events={context.events} canAdd={!readOnly && canAdd} onSave={onCommit} onSelect={onSelect} onDelete={onDelete} readOnly={readOnly} />
    {readOnly && context.sessions.length > 0 && <div className="coach-print-week-list"><strong>Einheiten der Woche</strong><ul>
      {[...context.sessions].sort((a, b) => (a.plan.start || a.plan.end).localeCompare(b.plan.start || b.plan.end) || (a.plan.slot?.minute ?? -1) - (b.plan.slot?.minute ?? -1))
        .map(({ id, plan }) => <li key={id}>{dateLabel(plan.start || plan.end)}{plan.slot?.minute !== undefined ? " · " + timeLabel(plan.slot.minute) + (plan.slot.duration ? "–" + timeLabel(plan.slot.minute + plan.slot.duration) : "") : ""} · {plan.title} <TrainingTypePill value={trainingTypeOf(plan)} /></li>)}
    </ul></div>}
  </section>;
}
