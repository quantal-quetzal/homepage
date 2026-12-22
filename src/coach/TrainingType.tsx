import { trainingTypeLabels, trainingTypes } from "./planning";
import type { TrainingType } from "./planning";

export function TrainingTypePill({ value }: { value: TrainingType }) {
  return <span className="coach-type-pill" data-type={value}>{trainingTypeLabels[value]}</span>;
}

export function TrainingTypeField({ value, onChange }: { value: TrainingType; onChange: (value: TrainingType) => void }) {
  return <label className="coach-field">Art<select value={value} onChange={(event) => onChange(event.target.value as TrainingType)}>
    {trainingTypes.map((type) => <option key={type} value={type}>{trainingTypeLabels[type]}</option>)}
  </select></label>;
}
