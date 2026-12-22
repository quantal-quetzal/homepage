import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { draftAiAvailable, suggestDraftText } from "./draftAdvice";
import { draftSeason, localDay } from "./quickPlanning";
import {
  newPlanId, blockedText, firstIsoMonday, hasSeasonWeeks, weekInputDate, weekInputValue, isTarget, calendarText, childDrafts, dateLabel, dayValue, emptyPlan, eventsForPeriod, isoDay, mesoPhases, nextPlanKind, periodIssue, periodLabel,
  planKindLabels, recommendedChildCount,
} from "./planning";
import type { MesoPhase, PhaseWindows, PlanKind, PlanNode, SeasonPlan, WorkspaceSnapshot } from "./planning";

import { MacroPlanner } from "./MacroPlanner";
import { calendarRange } from "./calendar";
import { Events } from "./Events";
import { defaultWindows, highlightIssues, macroPhaseDrafts, seasonMacroDrafts } from "./periodization";

export function Field({ label, value, onChange, type = "text", rows, step }: {
  label: string; value: string; onChange: (value: string) => void; type?: string; rows?: number; step?: string;
}) {
  const id = useId();
  return <label className="coach-field" htmlFor={id}>{label}{rows
    ? <textarea id={id} aria-label={label} value={value} rows={rows} onChange={(event) => onChange(event.target.value)} />
    : <input id={id} type={type} value={value} min={type === "number" ? 0 : undefined} step={step} onChange={(event) => onChange(event.target.value)} />}
  </label>;
}

export function SeasonWeekField({ end = false, value, onChange }: {
  end?: boolean; value: string; onChange: (date: string) => void;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const input = inputRef.current;
    if (input && input.value !== weekInputValue(value)) input.value = weekInputValue(value);
  }, [value]);
  return <label className="coach-field" htmlFor={id}>{end ? "Letzte Kalenderwoche" : "Erste Kalenderwoche"}
    <input ref={inputRef} id={id} type="week" defaultValue={weekInputValue(value)} placeholder="JJJJ-Www"
      onChange={(event) => {
        const input = event.currentTarget;
        const date = weekInputDate(input.value, end);
        input.setCustomValidity(!input.value || date ? "" : "Gib eine gültige Kalenderwoche ein.");
        if (!input.value || date) onChange(date);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.validity.valid) {
          event.currentTarget.value = weekInputValue(value);
          event.currentTarget.setCustomValidity("");
        }
      }} />
  </label>;
}

const weekdays = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
export function TrainingDaysField({ days, onChange }: { days: number[]; onChange: (days: number[]) => void }) {
  return <div className="coach-stack"><strong>Trainingstage</strong>
    <div className="coach-actions coach-day-options">
      {weekdays.map((day, index) => <label key={day} className="coach-check-label"><input type="checkbox" checked={days.includes(index)}
        onChange={(event) => onChange(event.target.checked ? [...days, index].sort((a, b) => a - b) : days.filter((value) => value !== index))} />{day}</label>)}
    </div>
  </div>;
}

export function CreationDialog({ title, context, onCancel, children, wide }: {
  title: string; context?: string; onCancel: () => void; children: ReactNode; wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previouslyFocused = document.activeElement;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>(".coach-new-training textarea")?.focus({ preventScroll: true });
    return () => {
      dialog?.close();
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={ref} className={wide ? "coach-creation-dialog coach-season-dialog" : "coach-creation-dialog"} aria-labelledby={heading} onCancel={(event) => {
    event.preventDefault();
    onCancel();
  }}>
    <div className="coach-dialog-heading coach-section-heading">
      <div><h2 id={heading}>{title}</h2>{context && <p className="coach-muted">{context}</p>}</div>
      <button className="coach-icon-button" type="button" aria-label="Dialog schließen" onClick={onCancel}><X size={18} /></button>
    </div>
    {children}
  </dialog>;
}

export function SessionDate({ value, initial, parent, onChange }: {
  value: string; initial: string; parent: SeasonPlan | undefined; onChange: (day: string) => void;
}) {
  const today = localDay();
  const dates = ["Heute", "Morgen"].map((label, index) => ({ label, day: isoDay(today + index) }))
    .filter(({ day }) => !parent || ((!parent.start || day >= parent.start) && (!parent.end || day <= parent.end)));
  if (initial && !dates.some(({ day }) => day === initial)) dates.push({ label: dateLabel(initial), day: initial });
  return <div className="coach-actions coach-shortcuts" role="group" aria-label="Termin">
    <button type="button" className="coach-button" aria-pressed={!value} onClick={() => onChange("")}>Ohne Termin</button>
    {dates.map(({ day, label }) => <button key={day} type="button" className="coach-button" aria-pressed={day === value}
      onClick={() => onChange(day)}>{label}</button>)}
    <details className="coach-date-choice"><summary>{value && !dates.some(({ day }) => day === value) ? dateLabel(value) : "Anderer Tag"}</summary>
      <Field label="Datum" type="date" value={value} onChange={onChange} />
    </details>
  </div>;
}

export function Schedule({ days, frequency, onDays, onFrequency }: {
  days: number[]; frequency: string; onDays: (value: number[]) => void; onFrequency: (value: string) => void;
}) {
  const [custom, setCustom] = useState(Boolean(frequency));
  return <div className="coach-stack">
    <TrainingDaysField days={days} onChange={(value) => {
      onDays(value);
      if (!custom) onFrequency("");
    }} />
    <label className="coach-check-label"><input type="checkbox" checked={custom}
      onChange={(e) => { setCustom(e.target.checked); if (!e.target.checked) onFrequency(""); }} />
      {days.length ? "Abweichende Anzahl festlegen" : "Nur Anzahl festlegen"}</label>
    {custom && <Field label="Einheiten pro Woche" type="number" value={frequency} onChange={onFrequency} />}
  </div>;
}

export function ProjectWizard({ initialPlan, onCreate, onCancel, hasSessions, asCopy = false, manual, existingMacros }: {
  manual?: boolean; existingMacros?: SeasonPlan[]; asCopy?: boolean;
  initialPlan?: SeasonPlan; onCreate: (workspace: WorkspaceSnapshot) => void; hasSessions?: boolean; onCancel: () => void;
}) {
  const [plan, setPlan] = useState(initialPlan ?? emptyPlan);
  const [draft, setDraft] = useState<WorkspaceSnapshot | null>(null);
  const [review, setReview] = useState<WorkspaceSnapshot | null>(null);
  const windows = plan.phaseWindows ?? defaultWindows;
  const year = new Date().getFullYear();
  const issue = periodIssue(plan);
  const issues = highlightIssues(plan);
  const create = (start: string, end: string, yearLabel?: number) => {
    const years = yearLabel ?? [...new Set([weekInputValue(start).slice(0, 4), weekInputValue(end).slice(0, 4)])].join("/");
    onCreate({ rootPlan: { ...emptyPlan, start, end, title: "Saison " + years }, subplans: [], activeNodeId: "root" });
  };
  const frame = calendarRange(plan);
  if (manual && frame) return <MacroPlanner plan={plan} frame={frame} existing={existingMacros ?? []} asCopy={asCopy} onCreate={onCreate} onCancel={onCancel} />;
  if (draft) return <SeasonPreview asCopy={asCopy} draft={draft} windows={windows} onBack={(workspace) => {
    setReview(workspace);
    setDraft(null);
  }} onCancel={onCancel} onCreate={onCreate} />;
  const dates = <div className="coach-fields">
    <SeasonWeekField value={plan.start} onChange={(start) => setPlan({ ...plan, start })} />
    <SeasonWeekField end value={plan.end} onChange={(end) => setPlan({ ...plan, end })} />
  </div>;
  const disabled = !plan.start || !plan.end || Boolean(issue) || issues.length > 0;
  if (!initialPlan) return <CreationDialog title="Saison planen" onCancel={onCancel}>
    <div className="coach-dialog-body coach-stack">
      <div className="coach-season-years">
        {[year, year + 1].map((y) => <button key={y} type="button" className="coach-button"
          onClick={() => create(isoDay(firstIsoMonday(y)), isoDay(firstIsoMonday(y + 1) - 1), y)}>{y}</button>)}
      </div>
      <details className="coach-editor"><summary>Eigener Zeitraum</summary>
        {dates}
        {issue && <p role="status" className="coach-error">{issue}</p>}
        <button type="button" className="coach-button coach-button-primary" disabled={disabled}
          onClick={() => create(plan.start, plan.end)}>Saison anlegen</button>
      </details>
    </div>
  </CreationDialog>;
  return <CreationDialog title={manual ? "Makrozyklen planen" : "Saisonentwurf planen"} context={plan.title} onCancel={onCancel}>
    <div className="coach-dialog-body coach-stack">
      <details className="coach-period" open={!initialPlan.start || !initialPlan.end}>
        <summary>{periodLabel(plan) || "Zeitraum wählen"}</summary>{dates}
      </details>
      {issue && <p className="coach-error">{issue}</p>}
      <Events plan={plan} onChange={(seasonHighlights) => setPlan({ ...plan, seasonHighlights })} />
      {issues.map((message, index) => <p className="coach-error" key={index}>{message}</p>)}
      {asCopy && <p className="coach-muted">Die neue Aufteilung wird als Kopie gespeichert. Deine bisherige Planung bleibt erhalten.</p>}
      {hasSessions && <p className="coach-muted">Deine Einheiten bleiben erhalten.</p>}
    </div>
    <div className="coach-dialog-actions coach-actions">
      <button className="coach-button coach-button-primary" disabled={disabled}
        onClick={() => setDraft(review?.rootPlan === plan ? review : draftSeason(plan, localDay(), false, windows))}>Vorschau ansehen</button>

    </div>
  </CreationDialog>;
}

function SeasonPreview({ draft, windows, onBack, onCancel, onCreate, asCopy }: {
  asCopy: boolean;
  draft: WorkspaceSnapshot; windows: PhaseWindows;
  onBack: (workspace: WorkspaceSnapshot) => void; onCancel: () => void; onCreate: (workspace: WorkspaceSnapshot) => void;
}) {
  const [snapshot, setSnapshot] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const macros = snapshot.subplans.filter(({ plan }) => plan.kind === "Makrozyklus");
  const mesos = snapshot.subplans.filter(({ plan }) => plan.kind === "Mesoplan");
  const [macroId, setMacroId] = useState(macros[0]?.id ?? "");
  const [phaseId, setPhaseId] = useState("");
  const [showMacroEditor, setShowMacroEditor] = useState(false);
  const macro = macros.find(({ id }) => id === macroId);
  const selectedPhases = mesos.filter(({ parentId }) => parentId === macroId)
    .sort((a, b) => (a.plan.start || "9999").localeCompare(b.plan.start || "9999"));
  const warnings = selectedPhases.flatMap((node, index) => {
    const previous = selectedPhases[index - 1];
    if (!previous || !node.plan.start || !previous.plan.end) return [];
    const gap = dayValue(node.plan.start) - dayValue(previous.plan.end) - 1;
    return gap > 0 ? [`${gap} Tage ohne Mesophase vor ${node.plan.title}.`] :
      gap < 0 ? [`${previous.plan.title} und ${node.plan.title} überschneiden sich.`] : [];
  });
  const byId = new Map(snapshot.subplans.map((node) => [node.id, node]));
  const issues = [...macros, ...mesos].flatMap(({ parentId, plan }) => {
    const parent = byId.get(parentId)?.plan ?? snapshot.rootPlan;
    const issue = !plan.title.trim() ? "Ein Name fehlt." :
      !plan.start || !plan.end ? "Start und Ende fehlen." : periodIssue(plan, parent) || highlightIssues(plan)[0];
    return issue ? [`${plan.title || planKindLabels[plan.kind]} · ${issue}`] : [];
  });
  for (const node of macros) {
    for (const event of node.plan.seasonHighlights ?? []) {
      if (event.start && !mesos.some(({ parentId, plan }) => parentId === node.id && plan.mesoPhase === "Wettkampf" &&
        plan.start && plan.start <= event.start && plan.end >= (event.end || event.start))) {
        issues.push(`${event.title} · Die Mesophase Wettkampf muss den Wettkampftermin abdecken.`);
      }
    }
  }
  const edit = (id: string, patch: Partial<SeasonPlan>) => setSnapshot((current) => ({
    ...current, subplans: current.subplans.map((node) => node.id === id ? { ...node, plan: { ...node.plan, ...patch } } : node),
  }));
  function newPhase(parent: PlanNode, plan: SeasonPlan) {
    return { id: newPlanId(), parentId: parent.id, plan };
  }
  const resetPhases = (node: PlanNode) => {
    const updated = macroPhaseDrafts(node.plan, windows).map((phase) => newPhase(node, phase));
    setPhaseId("");
    setSnapshot((current) => ({ ...current, subplans: [...current.subplans.filter(({ parentId }) => parentId !== node.id), ...updated] }));
  };
  const ai = async () => {
    if (!macro) return;
    const slots = [macro, ...selectedPhases];
    setBusy(true);
    setStatus("");
    try {
      const advice = await suggestDraftText(macro.plan, slots.map(({ plan }) => plan), "focus");
      const goals = new Map(slots.map(({ id }, index) => [id, advice[index]]));
      setSnapshot((current) => ({ ...current, subplans: current.subplans.map((node) => {
        const goal = goals.get(node.id);
        return goal ? { ...node, plan: { ...node.plan, goal } } : node;
      }) }));
      setStatus("Schwerpunkte sind in der Vorschau.");
    } catch {
      setStatus("Die KI konnte keine Schwerpunkte ergänzen. Der Entwurf ist weiter bearbeitbar.");
    } finally { setBusy(false); }
  };
  const phaseFields = (node: PlanNode) => <div className="coach-stack coach-phase-form">
    <div className="coach-fields">
      <label className="coach-field">Mesophase<select aria-label="Mesophase" value={node.plan.mesoPhase ?? ""}
        onChange={(event) => {
          const value = event.target.value as MesoPhase;
          edit(node.id, { mesoPhase: value, title: value });
        }}><option value="" disabled>Phase wählen</option>{mesoPhases.map((phase) => <option key={phase} value={phase}>{phase}</option>)}</select></label>
      <Field label="Name der Mesophase" value={node.plan.title} onChange={(title) => edit(node.id, { title })} />
      <Field label="Start der Mesophase" type="date" value={node.plan.start} onChange={(start) => edit(node.id, { start })} />
      <Field label="Ende der Mesophase" type="date" value={node.plan.end} onChange={(end) => edit(node.id, { end })} />
    </div>
    <Field label="Schwerpunkt der Mesophase" value={node.plan.goal} onChange={(goal) => edit(node.id, { goal })} rows={2} />
    <div className="coach-actions">
      <button type="button" className="coach-button" onClick={() => setPhaseId("")}>Fertig</button>
      <button type="button" className="coach-button" onClick={() => {
        setSnapshot((current) => ({ ...current, subplans: current.subplans.filter(({ id }) => id !== node.id) }));
        setPhaseId("");
      }}>Phase aus Entwurf entfernen</button>
    </div>
  </div>;

  return <CreationDialog wide title="Vorschau" context={snapshot.rootPlan.title} onCancel={onCancel}>
    <form className="coach-dialog-form" onSubmit={(event) => {
      event.preventDefault();
      if (!busy && !issues.length && macro) onCreate(snapshot);
    }}>
      <div className="coach-dialog-body coach-stack">
        {macros.length > 1 && <nav className="coach-season-macros" aria-label="Makrozyklen im Entwurf">
          {macros.map((node) => <button key={node.id} type="button" className="coach-button" disabled={busy}
            aria-pressed={node.id === macroId} onClick={() => { setMacroId(node.id); setPhaseId(""); setShowMacroEditor(false); setStatus(""); }}>
            <strong>{node.plan.title || "Makrozyklus"}</strong><small>{periodLabel(node.plan)}</small>
          </button>)}
        </nav>}
        {macro && <fieldset className="coach-week-draft-fields" disabled={busy}>
          <div className="coach-section-heading">
            <div><h3>{macro.plan.title}</h3>
              {macros.length === 1 && <p className="coach-muted">{periodLabel(macro.plan)}</p>}
              {(macro.plan.seasonHighlights ?? []).map((highlight) => <p className="coach-macro-highlight" key={highlight.title}>
                <strong>{highlight.title}</strong> · {periodLabel({ start: highlight.start, end: highlight.end || highlight.start })}
                {highlight.source && <> · <a href={highlight.source} target="_blank" rel="noreferrer">Terminquelle</a></>}
              </p>)}
            </div>
            <button type="button" className="coach-link-action" aria-expanded={showMacroEditor}
              onClick={() => setShowMacroEditor(!showMacroEditor)}>{showMacroEditor ? "Fertig" : "Zyklus bearbeiten"}</button>
          </div>
          {showMacroEditor && <div className="coach-stack coach-phase-form">
            <Field label="Name des Makrozyklus" value={macro.plan.title} onChange={(title) => edit(macro.id, { title })} />
            <div className="coach-fields">
              <Field label="Makrostart" type="date" value={macro.plan.start} onChange={(start) => edit(macro.id, { start })} />
              <Field label="Makroende" type="date" value={macro.plan.end} onChange={(end) => edit(macro.id, { end })} />
            </div>
            <Field label="Schwerpunkt des Makrozyklus" value={macro.plan.goal} onChange={(goal) => edit(macro.id, { goal })} rows={2} />
            <div><button type="button" className="coach-button" onClick={() => {
              if (window.confirm("Die Mesophasen dieses Entwurfs neu aus dem Makrozeitraum ableiten?")) resetPhases(macro);
            }}>Mesophasen neu ableiten</button></div>
          </div>}
          <div className="coach-section-heading">
            <h4>Mesophasen</h4>
            <button type="button" className="coach-button" onClick={() => {
              const next = newPhase(macro, { ...emptyPlan, kind: "Mesoplan", title: "Neue Mesophase", group: macro.plan.group,
                ...(macro.plan.trainingDays ? { trainingDays: macro.plan.trainingDays } : {}), sessions: macro.plan.sessions });
              setSnapshot((current) => ({ ...current, subplans: [...current.subplans, next] }));
              setPhaseId(next.id);
            }}><Plus size={16} /> Phase hinzufügen</button>
          </div>
          <ol className="coach-season-phases">
            {selectedPhases.map((node) => <li key={node.id}>
              <button type="button" className="coach-phase-row" aria-expanded={phaseId === node.id}
                onClick={() => setPhaseId(phaseId === node.id ? "" : node.id)}>
                <strong>{node.plan.title || node.plan.mesoPhase || "Mesophase"}</strong>
                <span>{periodLabel(node.plan)}</span><span className="coach-phase-action">{phaseId === node.id ? "Schließen" : "Bearbeiten"}</span>
              </button>
              {phaseId === node.id ? phaseFields(node) : node.plan.goal && <p>{node.plan.goal}</p>}
            </li>)}
          </ol>
          {warnings.map((message) => <p className="coach-muted" key={message}>{message}</p>)}
          {draftAiAvailable && <div><button className="coach-button" type="button" disabled={busy} onClick={() => void ai()}>
            {busy ? "KI erstellt Schwerpunkte …" : "KI-Schwerpunkte für diesen Makrozyklus"}
          </button></div>}
        </fieldset>}
        {issues.length > 0 && <ul className="coach-error">{issues.map((message) => <li key={message}>{message}</li>)}</ul>}
        {status && <p role="status">{status}</p>}
      </div>
      <div className="coach-dialog-actions coach-actions">
        <button className="coach-button coach-button-primary" disabled={busy || issues.length > 0 || !macro}>{asCopy ? "Als Kopie speichern" : "Planung übernehmen"}</button>
        <button className="coach-link-action" type="button" disabled={busy} onClick={() => onBack(snapshot)}>Zurück</button>
      </div>
    </form>
  </CreationDialog>;
}

type DraftEdit = Partial<Pick<SeasonPlan, "title" | "start" | "end">>;
const wizardTitles: Partial<Record<PlanKind, string>> = {
  Jahresplan: "Saisons anlegen", Makrozyklus: "Makrozyklen anlegen", Mesoplan: "Mesozyklen anlegen",
};

export function ChildWizard({ parent, siblings, inheritedDates, grandparent, onCancel, onCreate }: {
  parent: SeasonPlan; siblings: PlanNode[]; inheritedDates: string; grandparent?: SeasonPlan | undefined;
  onCancel: () => void;
  onCreate: (parent: SeasonPlan, drafts: SeasonPlan[]) => void;
}) {
  const kind = nextPlanKind[parent.kind]!;
  const [amount, setAmount] = useState<number | null>(null);
  const [align, setAlign] = useState(true);

  const highlights = parent.seasonHighlights ?? [];
  const [start, setStart] = useState(parent.start);
  const [end, setEnd] = useState(parent.end);
  const [edits, setEdits] = useState<Record<number, DraftEdit>>({});

  const savedParent = { ...parent, start, end, seasonHighlights: highlights };
  const relevantInherited = eventsForPeriod(inheritedDates, start, end).map(({ line }) => line).join("\n");
  const frame = { ...savedParent, dates: [savedParent.dates, relevantInherited].filter(Boolean).join("\n") };
  const fullDates = blockedText(frame);
  const dated = eventsForPeriod(fullDates, start, end);
  const anchoredMeso = kind === "Mesoplan" && align && !siblings.length && highlights.some((event) => isTarget(event) && event.start);
  const standard = align && !siblings.length && (kind === "Makrozyklus" ? seasonMacroDrafts(savedParent) : kind === "Mesoplan" ? macroPhaseDrafts(savedParent) : []);
  const suggested = (standard && standard.length) || recommendedChildCount({
    ...frame, dates: align && kind !== "Makrozyklus" ? fullDates : "",
  }, siblings.length);
  const quantity = anchoredMeso ? suggested : amount ?? suggested;
  const candidatesForDates = (amount === null || anchoredMeso) && standard && standard.length ? standard : childDrafts({
    ...frame, dates: calendarText({ dates: parent.dates, seasonHighlights: highlights.filter(isTarget) }),
  }, quantity, siblings.length, true, {
    siblings: siblings.map(({ plan }) => plan), alignWithEvents: align,
  });
  const drafts = candidatesForDates.map((draft, index) => ({
    ...draft,
    ...edits[index],
  }));
  const issues = highlightIssues(savedParent);
  if (kind === "Mesoplan" && highlights.filter(isTarget).length > 1) issues.push("Pro Makrozyklus lässt sich ein Highlight einplanen.");
  const frameIssue = start === parent.start && end === parent.end ? "" : periodIssue(savedParent, grandparent);
  const invalid = issues.length > 0 || Boolean(frameIssue) ||
    drafts.some((draft) => periodIssue(draft, frame));
  const edit = (index: number, values: DraftEdit) => setEdits((current) => ({ ...current, [index]: { ...current[index], ...values } }));
  const title = wizardTitles[kind] ?? "Unterpläne anlegen";

  return <CreationDialog title={title} context={`${parent.title || planKindLabels[parent.kind]} · ${periodLabel(frame)}`} onCancel={onCancel}>
    <form className="coach-dialog-form" onSubmit={(event) => {
      event.preventDefault();
      if (!invalid) onCreate(savedParent, drafts.map((draft) => ({
        ...draft, title: draft.title.trim() || planKindLabels[draft.kind],
        dates: eventsForPeriod(parent.dates, draft.start, draft.end).map(({ line }) => line).join("\n"),
      })));
    }}>
      <div className="coach-dialog-body coach-stack">
        <div className="coach-fields">
          {!anchoredMeso && <label className="coach-field">Anzahl<select aria-label="Anzahl" value={amount ?? ""} onChange={(event) => setAmount(event.target.value ? Number(event.target.value) : null)}>
            <option value="">Vorschlag ({suggested})</option>
            {Array.from({ length: 24 }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
          </select></label>}
        </div>
        {parent.kind !== "Makrozyklus" && <details className="coach-editor" open={(!parent.start || !parent.end) ? true : undefined}>
          <summary>Zeitraum für {planKindLabels[parent.kind]} bearbeiten</summary>
          <div className="coach-fields">
            {hasSeasonWeeks(parent) ? <>
              <SeasonWeekField value={start} onChange={setStart} />
              <SeasonWeekField end value={end} onChange={setEnd} />
            </> : <>
              <Field label="Rahmenstart" type="date" value={start} onChange={setStart} />
              <Field label="Rahmenende" type="date" value={end} onChange={setEnd} />
            </>}
          </div>
        </details>}
        {frameIssue && <p className="coach-error">{frameIssue}</p>}
        {issues.map((message, index) => <p className="coach-error" key={index}>{message}</p>)}
        {dated.length > 0 && <label className="coach-check-label"><input type="checkbox" checked={align}
          onChange={(event) => setAlign(event.target.checked)} />Zyklusgrenzen an Terminen ausrichten</label>}
        <div className="coach-stack">
          <h3>Vorschau</h3>
          {drafts.map((draft, index) => {
            const issue = periodIssue(draft, frame);
            const events = eventsForPeriod(fullDates, draft.start, draft.end);
            const fields = <>
              <Field label="Name" value={draft.title} onChange={(title) => edit(index, { title })} />
              {draft.kind === "Jahresplan" ? <div className="coach-fields">
                  <SeasonWeekField value={draft.start} onChange={(start) => edit(index, { start })} />
                  <SeasonWeekField end value={draft.end} onChange={(end) => edit(index, { end })} />
                </div> : <div className="coach-fields"><Field label="Start" type="date" value={draft.start} onChange={(start) => edit(index, { start })} />
                  <Field label="Ende" type="date" value={draft.end} onChange={(end) => edit(index, { end })} /></div>}
              {issue && <p className="coach-error">{issue}</p>}
            </>;
            return <div className="coach-draft coach-creation-preview" key={index}>
              {drafts.length === 1 ? fields : <details>
                <summary><strong>{draft.title || `Entwurf ${index + 1}`}</strong><span>{periodLabel(draft)}</span>
                  {issue && <span className="coach-error">Zeitraum prüfen</span>}</summary>
                <div className="coach-stack">{fields}</div>
              </details>}
              {events.length > 0 && <p className="coach-muted">{events.map(({ line }) => line).join(" · ")}</p>}
            </div>;
          })}
        </div>
      </div>
      <div className="coach-dialog-actions coach-actions">
        <button className="coach-button coach-button-primary" disabled={invalid}>{quantity === 1 ? "Unterplan erstellen" : `${quantity} Unterpläne erstellen`}</button>
        <button className="coach-button" type="button" onClick={onCancel}>Abbrechen</button>
      </div>
    </form>
  </CreationDialog>;
}
