import { useEffect, useState } from "react";
import { CreationDialog, Field, SessionDate } from "./CreationDialog";
import { newPlanId, dateLabel, emptyPlan, periodIssue } from "./planning";
import type { SeasonPlan, TrainingType, WorkspaceSnapshot } from "./planning";
import { destinations, placeSessions } from "./quickPlanning";
import { Placement } from "./Placement";
import TrainingEditor from "./TrainingEditor";
import { TrainingTypeField } from "./TrainingType";

type Props = {
  workspace?: WorkspaceSnapshot;
  frame?: SeasonPlan;
  initialDate?: string;
  fixedParent?: string;
  library?: { id: string; workspace: WorkspaceSnapshot }[];
  onCancel: () => void;
  onCreate: (workspace: WorkspaceSnapshot, projectId: string) => void;
};

export default function NewTraining({ workspace, frame, initialDate = "", fixedParent, library = [], onCancel, onCreate }: Props) {
  const [projectId, setProjectId] = useState("");
  const [date, setDate] = useState(initialDate);
  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [writing, setWriting] = useState(false);
  const [trainingType, setTrainingType] = useState<TrainingType>("swim");
  const selected = workspace ?? library.find((item) => item.id === projectId)?.workspace;
  const usedNames = new Set(library.map((item) => item.workspace.rootPlan.title));
  let index = 1;
  while (usedNames.has("Entwurf " + index)) index++;
  const rootPlan = selected?.rootPlan ?? { ...emptyPlan, title: name.trim() ||
    (date ? "Training vom " + dateLabel(date) : "Entwurf " + index) };
  const snapshot = selected ?? { rootPlan, subplans: [], activeNodeId: "root" };
  const context = frame ?? rootPlan;
  const plan: SeasonPlan = {
    ...emptyPlan, kind: "Trainingseinheit", trainingType, start: date, end: date, title: title.trim(),
    group: context.group, constraints: context.constraints,
  };
  const options = date && !fixedParent ? destinations(snapshot, plan) : [];
  const destination = fixedParent ?? (parent || (options.length === 1 ? options[0]!.id : "root"));
  const issue = periodIssue(plan, fixedParent ? context : rootPlan) || periodIssue(plan, rootPlan);
  const dirty = writing || trainingType !== "swim" || Boolean(title || name || initialDate !== date);
  const cancel = () => {
    if (!dirty || window.confirm("Entwurf verwerfen?")) onCancel();
  };
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const sources = selected ? [{ workspace: selected }] : library;
  const templates = sources.flatMap(({ workspace: source }) => source.subplans.flatMap(({ plan }) =>
    plan.kind === "Trainingseinheit" && plan.trainingText?.trim() ? [{
      date: plan.start, text: plan.trainingText,
      label: [source.rootPlan.title, dateLabel(plan.start), plan.title, plan.trainingText.trim().split("\n")[0]?.slice(0, 60)].filter(Boolean).join(" · "),
    }] : [])).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  const settings = <>
    <div className="coach-fields"><Field label="Titel/Ort" value={title} onChange={setTitle} />
      <TrainingTypeField value={trainingType} onChange={setTrainingType} /></div>
    <SessionDate value={date} initial={initialDate} parent={fixedParent ? context : rootPlan}
      onChange={(value) => { setDate(value); setParent(""); }} />
    {issue && <p role="alert" className="coach-error">{issue}</p>}
    {date && snapshot.subplans.some((node) => node.plan.kind === "Trainingseinheit" && node.plan.start === date) &&
      <small>Für diesen Tag gibt es bereits ein Training.</small>}
    {options.length > 0 && <Placement options={options} value={destination} onChange={setParent} />}
    {!workspace && <details className="coach-editor">
      <summary>Vorhaben (optional)</summary>
      <div className="coach-stack">
        {!workspace && library.length > 0 && <label className="coach-field">Vorhaben
          <select aria-label="Vorhaben" value={projectId} onChange={(e) => { setProjectId(e.target.value); setParent(""); }}>
            <option value="">Neu anlegen</option>
            {library.map((item) => <option value={item.id} key={item.id}>{item.workspace.rootPlan.title}</option>)}
          </select>
        </label>}
        {!selected && <Field label="Name des Vorhabens" value={name} onChange={setName} />}
      </div>
    </details>}
  </>;

  return <CreationDialog wide title="Training planen" onCancel={cancel}>
    <TrainingEditor text="" unit="" volume="" frameDirty={false} interpret={trainingType === "swim"} onDirty={setWriting}
      creation={{ settings, templates, invalid: Boolean(issue), allowEmpty: Boolean(date || title.trim()), onCancel: cancel }}
      onSave={(trainingText, meters, seriesHints) => {
        const heading = trainingText.trim().match(/^#{1,6}[ \t]+([^\r\n]+)/)?.[1]?.trim().slice(0, 60);
        const count = snapshot.subplans.filter((node) => node.plan.kind === "Trainingseinheit").length;
        const unit = { ...plan, trainingText, seriesHints, title: title.trim() || heading || "Einheit " + (count + 1),
          ...(trainingType === "swim" ? { volumeMode: "automatic" as const, ...(meters ? { weeklyVolume: String(meters), volumeUnit: "m" } : {}) } : { volumeMode: "manual" as const }) };
        onCreate(placeSessions(snapshot, [{ plan: unit, destination }], () => newPlanId()), projectId);
      }} />
  </CreationDialog>;
}
