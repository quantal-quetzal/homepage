import { Plus, X } from "lucide-react";
import { isTarget } from "./planning";
import type { SeasonHighlight, SeasonPlan } from "./planning";

export function Events({ plan, onChange, allowTarget = true }: {
  plan: SeasonPlan; onChange: (events: SeasonHighlight[]) => void; allowTarget?: boolean;
}) {
  const events = plan.seasonHighlights ?? [];
  if (!allowTarget && !events.length) return null;
  return <div className="coach-stack">
    {allowTarget && <div>
      <h3>Saisonhighlights zur Makrozyklusplanung</h3>
      <p className="coach-muted">Jedes Datum richtet einen Makrozyklus auf diesen Tag aus. Ohne Highlights entsteht ein durchgehender Aufbau.</p>
    </div>}
    {events.map((event, index) => {
      const change = (patch: Partial<SeasonHighlight>) => {
        const next = { ...event, ...patch };
        delete next.source;
        onChange(events.map((item, i) => i === index ? next : item));
      };
      const label = isTarget(event) ? "Highlight" : "Termin";
      return <div className="coach-highlight coach-field" key={index}>
        <input aria-label={label + " " + (index + 1)} placeholder="Name" value={event.title === "Highlight" ? "" : event.title}
          onChange={(e) => change({ title: e.target.value.trim() ? e.target.value : label })} />
        <input aria-label={"Datum für " + label + " " + (index + 1)} type="date" value={event.start}
          onChange={(e) => change({ start: e.target.value })} />
        <button type="button" className="coach-icon-button" aria-label={label + " entfernen"}
          onClick={() => onChange(events.filter((_, i) => i !== index))}><X size={16} /></button>
        {event.end && <label className="coach-field">Bis<input type="date" min={event.start} value={event.end} onChange={(e) => change({ end: e.target.value })} /></label>}
        {event.source && <a href={event.source} target="_blank" rel="noreferrer">Terminquelle</a>}
      </div>;
    })}
    {allowTarget && <div className="coach-actions">
      <button className="coach-button" type="button" onClick={() =>
        onChange([...events, { title: "Highlight", start: "", end: "", category: "target" }])}>
        <Plus size={16} /> Highlight hinzufügen
      </button>
    </div>}
  </div>;
}
