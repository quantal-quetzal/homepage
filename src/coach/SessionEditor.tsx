import { useState } from "react";
import { saveSessionText, trainingTypeOf } from "./planning";
import type { SeasonPlan } from "./planning";
import TrainingEditor, { TrainingText } from "./TrainingEditor";

export default function SessionEditor({ plan, onSave, onDirty }: {
  plan: SeasonPlan; onSave: (plan: SeasonPlan) => void; onDirty: (dirty: boolean) => void;
}) {
  const [editing, setEditing] = useState(!plan.trainingText?.trim());
  const cancel = () => { onDirty(false); setEditing(false); };
  return <section className="coach-stack coach-session-editor" aria-label="Trainingsausarbeitung">
    <div className="coach-section-heading"><h3>Trainingsausarbeitung</h3><div className="coach-actions">
      {!editing && <button className="coach-button" onClick={() => setEditing(true)}>Text bearbeiten</button>}
    </div></div>
    {!editing ? <>
      <TrainingText text={plan.trainingText ?? ""} readings={plan.seriesHints ?? []} interpret={trainingTypeOf(plan) === "swim"} /></> :
      <TrainingEditor text={plan.trainingText ?? ""} readings={plan.seriesHints ?? []} volume={plan.weeklyVolume} unit={plan.volumeUnit} frameDirty={false}
        interpret={trainingTypeOf(plan) === "swim"} onDirty={onDirty}
        creation={{ settings: null, templates: [], invalid: false, allowEmpty: true, onCancel: cancel }}
        onSave={(trainingText, meters, seriesHints) => {
          onSave(saveSessionText(plan, trainingText, seriesHints, meters)); onDirty(false); setEditing(false);
        }} />}
  </section>;
}
