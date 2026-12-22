import { periodLabel } from "./planning";
import type { PlanNode } from "./planning";

export function Placement({ options, value, onChange }: {
  options: PlanNode[]; value: string; onChange: (id: string) => void;
}) {
  return <label className="coach-field">Zuordnung
    <select aria-label="Zuordnung" value={value} onChange={(event) => onChange(event.target.value)}>
      {!value && <option value="">Bitte auswählen</option>}
      {options.map(({ id, plan }) => <option key={id} value={id}>
        {plan.title} · {periodLabel(plan)}{plan.kind === "Mesoplan" ? " · neuer Mikrozyklus" : ""}
      </option>)}
      <option value="root">Noch nicht zugeordnet</option>
    </select>
  </label>;
}
