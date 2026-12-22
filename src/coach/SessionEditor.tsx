import { useState } from "react";
import { saveSessionText, trainingTypeOf } from "./planning";
import type { SeasonPlan, WorkspaceSnapshot } from "./planning";
import TrainingEditor, { TrainingText } from "./TrainingEditor";
import CoachChat from "./CoachChat";

export default function SessionEditor({ plan, workspace, onSave, onDirty }: {
  plan: SeasonPlan; workspace: WorkspaceSnapshot; onSave: (plan: SeasonPlan) => void; onDirty: (dirty: boolean) => void;
}) {
  const [editing, setEditing] = useState(!plan.trainingText?.trim());
  const [assistantOpen, setAssistantOpen] = useState(false);
  const cancel = () => { onDirty(false); setEditing(false); setAssistantOpen(false); };
  return <section className="coach-stack coach-session-editor" aria-label="Trainingsausarbeitung">
    <div className="coach-section-heading"><h3>Trainingsausarbeitung</h3><div className="coach-actions">
      {!editing && <button className="coach-button" onClick={() => setEditing(true)}>Text bearbeiten</button>}
      {trainingTypeOf(plan) === "swim" && <button className="coach-button" aria-expanded={assistantOpen} onClick={() => {
        setEditing(true); setAssistantOpen(!assistantOpen);
      }}>Trainingsplanassistent {assistantOpen ? "schließen" : "öffnen"}</button>}
    </div></div>
    {!editing ? <>
      <TrainingText text={plan.trainingText ?? ""} readings={plan.seriesHints ?? []} interpret={trainingTypeOf(plan) === "swim"} /></> :
      <TrainingEditor text={plan.trainingText ?? ""} readings={plan.seriesHints ?? []} volume={plan.weeklyVolume} unit={plan.volumeUnit} frameDirty={false}
        interpret={trainingTypeOf(plan) === "swim"} onDirty={onDirty}
        assistant={assistantOpen ? (draft, apply) => <CoachChat embedded workspace={workspace} plan={plan} onApply={onSave} valid={() => true} trainingDraft={draft} onApplyTraining={apply} /> : undefined}
        creation={{ settings: null, templates: [], invalid: false, allowEmpty: true, onCancel: cancel }}
        onSave={(trainingText, meters, seriesHints) => {
          onSave(saveSessionText(plan, trainingText, seriesHints, meters)); onDirty(false); setEditing(false); setAssistantOpen(false);
        }} />}
  </section>;
}
