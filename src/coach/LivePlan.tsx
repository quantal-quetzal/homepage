import { useEffect, useState } from "react";
import { complete, formula, sumTerms, validReading } from "./interpretation";
import type { Reading } from "./interpretation";
import { distanceLabel, localSeriesTerms } from "./series";
import type { DistanceCheck } from "./series";
import { renderTrainingText } from "./markdown";

const memoryKey = "trainerstudio-series-v1";
function loadMemory(): Reading[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(memoryKey) ?? "[]");
    return Array.isArray(saved) ? saved.filter(validReading).slice(0, 60) : [];
  } catch { return []; }
}

export function LivePlan({ text, check, raw, onChange, onSelect, composing }: {
  text: string; check: DistanceCheck; raw: DistanceCheck; composing: boolean;
  onChange: (source: string, value?: Reading) => void; onSelect: (line: number) => void;
}) {
  const [memory, setMemory] = useState(loadMemory);
  const [memoryError, setMemoryError] = useState(false);
  const [settled, setSettled] = useState("");
  const lines = text.split(/\r?\n/);
  const remembered = new Map(memory.map((row) => [row.source, row]));

  useEffect(() => {
    if (composing) return;
    const timer = setTimeout(() => setSettled(text), 650);
    return () => clearTimeout(timer);
  }, [text, composing]);

  const remember = (row: Reading, remove: boolean) => {
    const next = loadMemory().filter((entry) => entry.source !== row.source);
    if (!remove) next.unshift({ ...row, origin: "memory" });
    try {
      localStorage.setItem(memoryKey, JSON.stringify(next.slice(0, 60)));
      setMemory(next.slice(0, 60));
      setMemoryError(false);
    } catch { setMemoryError(true); }
  };
  const fragments = [];
  let cursor = 0;
  const renderUntil = (end: number) => {
    const part = lines.slice(cursor, end).join("\n");
    if (part.trim()) {
      fragments.push(<div className="coach-training-text" key={"text-" + cursor}
        onClick={(event) => {
          const button = (event.target as Element).closest<HTMLButtonElement>("button[data-line]");
          if (button) onSelect(Number(button.dataset.line));
        }}
        dangerouslySetInnerHTML={{ __html: renderTrainingText(part, [], { lineOffset: cursor, live: true }) }} />);
    }
    cursor = end;
  };
  for (const { line, end, source, reason } of raw.questions) {
    renderUntil(line - 1);
    cursor = end;
    const approved = check.series.find((row) => row.line === line)?.reading;
    const learned = remembered.get(source);
    const local = localSeriesTerms(source);
    const offer = learned ?? (local ? { source, terms: local, origin: "local" as const } : undefined);
    const row = approved ?? offer;
    const waiting = composing || (settled !== text && end === lines.length) || !complete(source);
    const label = row?.origin === "memory" ? "Gemerkt" : row?.origin === "local" ? "Lokal" : "Bestätigt";
    fragments.push(<div className={approved ? "coach-passage accepted" : waiting ? "coach-passage typing" : "coach-passage"} key={line}>
      <button type="button" className="coach-source" title="Im Text bearbeiten" onClick={() => onSelect(line)}>{source}</button>
      {row && (approved || !waiting) ? <>
        <div className="coach-reading">
          <small>{label}{approved ? " · übernommen" : " · Vorschlag"}</small>
          <strong>{formula(row.terms)}{sumTerms(row.terms) !== row.terms[0]?.meters ? " = " + distanceLabel(sumTerms(row.terms)) : ""}</strong>
        </div>
        <div className="coach-actions">
          <button type="button" className="coach-button" onClick={() => onChange(source, approved ? undefined : row)}>
            {approved ? "Zurücknehmen" : "Übernehmen"}
          </button>
          {approved && <button type="button" className="coach-button" title="Diese Passage im Browser wiedererkennen"
            onClick={() => remember(approved, Boolean(learned))}>{learned ? "Vergessen" : "Lokal merken"}</button>}
        </div>
      </> : !waiting ? <small>{reason} · nicht gezählt</small> :
        settled === text && <small>Eingabe offen</small>}
    </div>);
  }
  renderUntil(lines.length);

  return <section className="coach-live" aria-label="Live-Vorschau">
    <div className="coach-live-heading">
      <strong>Vorschau</strong>
      <output aria-live="polite">{check.total ? (check.questions.length ? "Bisher " : "") + distanceLabel(check.total) : ""}</output>
    </div>
    {!text.trim() && <p className="coach-muted">Serien mit Meterangabe werden hier direkt addiert.</p>}
    {fragments}
    {check.series.length > 0 && <small className="coach-muted">Lokal berechnet · Zum Bearbeiten Serie auswählen</small>}
    {memoryError && <p role="status">Die Schreibweise konnte nicht lokal gespeichert werden.</p>}
  </section>;
}
