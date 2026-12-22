import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { LivePlan } from "./LivePlan";
import type { Reading } from "./interpretation";
import { distanceLabel, matchingReadings, withReadings } from "./series";
import { checkTrainingText, renderPlainTrainingText, renderTrainingText } from "./markdown";
import { applyMarkdownEdit, continueMarkdownLine } from "./markdownEditing";

const template = "## Aufwärmen\n\n## Hauptteil\n\n## Abschluss";
const table = "| Inhalt | Umfang / Dauer | Intensität / Pause |\n| --- | --- | --- |\n|  |  |  |";

export function TrainingText({ text, readings, interpret = true }: { text: string; readings?: Reading[]; interpret?: boolean }) {
  return <div className="coach-training-text" dangerouslySetInnerHTML={{ __html: interpret ? renderTrainingText(text, readings) : renderPlainTrainingText(text) }} />;
}

export default function TrainingEditor({ text, readings = [], volume, unit, frameDirty, onSave, onDirty, creation, interpret = true, assistant }: {
  creation?: { settings: ReactNode; templates: { label: string; text: string }[]; invalid: boolean; allowEmpty: boolean; onCancel: () => void };
  text: string;
  readings?: Reading[];
  volume: string;
  unit: string;
  frameDirty: boolean;
  interpret?: boolean;
  assistant?: ((draft: string, readings: Reading[], onApply: (text: string, readings: Reading[]) => void) => ReactNode) | undefined;
  onSave: (text: string, meters: number | undefined, readings: Reading[]) => void;
  onDirty: (dirty: boolean) => void;
}) {
  const [editing, setEditing] = useState(Boolean(creation) || !text.trim());
  const [composing, setComposing] = useState(false);
  const [approved, setApproved] = useState(readings);
  const [delayText, setDelayText] = useState(text);
  const [draft, setDraft] = useState(text);
  const [adoption, setAdoption] = useState<string | null>(null);
  const raw = useMemo(() => checkTrainingText(draft), [draft]);
  const active = interpret ? matchingReadings(raw, approved) : approved;
  const changed = draft !== text || JSON.stringify(active) !== JSON.stringify(readings);
  const check = withReadings(raw, active);
  const shown = useMemo(() => checkTrainingText(delayText), [delayText]);
  const currentVolume = JSON.stringify([volume, unit, check.total]);
  useEffect(() => {
    if (composing || !editing) return;
    const timer = setTimeout(() => setDelayText(draft), 260);
    return () => clearTimeout(timer);
  }, [draft, composing, editing]);
  const useDistance = adoption === currentVolume;

  const canAdopt = check.total > 0 && (unit !== "m" || Number(volume) !== check.total);
  const textarea = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (adoption !== null && !useDistance) {
      setAdoption(null);
      onDirty(changed);
    }
  }, [adoption, useDistance, changed, onDirty]);
  const update = (value: string) => {
    setAdoption(null);
    setDraft(value);
    onDirty(value !== text || JSON.stringify(approved) !== JSON.stringify(readings));
  };
  const selectLine = (line: number) => {
    if (draft !== delayText) return;
    requestAnimationFrame(() => {
      const field = textarea.current;
      if (!field) return;
      const before = field.value.split("\n").slice(0, line - 1);
      const start = before.join("\n").length + (line > 1 ? 1 : 0);
      const end = field.value.indexOf("\n", start);
      field.focus();
      field.setSelectionRange(start, end === -1 ? field.value.length : end);
    });
  };
  const write = (from: number, to: number, value: string, selectionStart: number, selectionEnd: number) => {
    update(draft.slice(0, from) + value + draft.slice(to));
    requestAnimationFrame(() => {
      textarea.current?.focus();
      textarea.current?.setSelectionRange(selectionStart, selectionEnd);
    });
  };
  const inline = (marker: string, placeholder: string) => {
    const field = textarea.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end } = field;
    const content = draft.slice(start, end) || placeholder;
    write(start, end, marker + content + marker, start + marker.length, start + marker.length + content.length);
  };
  const lines = (prefix: string, placeholder: string) => {
    const field = textarea.current;
    if (!field) return;
    const start = field.selectionStart === 0 ? 0 : draft.lastIndexOf("\n", field.selectionStart - 1) + 1;
    const lastSelected = field.selectionEnd > field.selectionStart && draft[field.selectionEnd - 1] === "\n"
      ? field.selectionEnd - 1 : field.selectionEnd;
    const endOfLine = draft.indexOf("\n", lastSelected);
    const end = endOfLine < 0 ? draft.length : endOfLine;
    const content = draft.slice(start, end);
    const value = (content || placeholder).split("\n").map((line) => prefix + line).join("\n");
    write(start, end, value, start + prefix.length, start + value.length);
  };
  const insertTable = () => {
    const field = textarea.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end } = field;
    const value = (start ? "\n\n" : "") + table + "\n\n";
    write(start, end, value, start + value.length, start + value.length);
  };

  const disabled = creation ? creation.invalid || (!draft.trim() && !creation.allowEmpty) :
    (!changed && !useDistance) || (frameDirty && useDistance);
  return <section className={creation ? "coach-new-training" : "coach-panel coach-stack"} aria-label="Trainingsausarbeitung">
    {!creation && <div className="coach-section-heading">
      <h3 id="coach-training-heading">Trainingsausarbeitung</h3>
      {!editing && <button className="coach-button" onClick={() => { setEditing(true); setApproved(readings); setDelayText(text); }}>Text bearbeiten</button>}
    </div>}
    {!editing ? <TrainingText text={text} readings={readings} /> : <form className={creation ? "coach-dialog-form" : "coach-stack"} onSubmit={(event) => {
      event.preventDefault();
      if (disabled) return;
      if (creation) {
        onSave(draft, interpret && check.total && !check.questions.length ? check.total : undefined, active);
        return;
      }
      onDirty(false);
      if (changed || useDistance) onSave(draft, useDistance && canAdopt ? check.total : undefined, active);
      setAdoption(null);
      setEditing(!draft.trim());
    }}>
      <div className={creation ? "coach-dialog-body coach-stack" : "coach-stack"}>
      <div className="coach-live-grid">
        <div className="coach-training-input">
          <details className="coach-format">
          <summary>Formatierung</summary>
          <div className="coach-actions coach-editor-tools" role="group" aria-label="Textformatierung">
            {!draft.trim() && <button type="button" className="coach-button" onClick={() => update(template)}>Gliederung einfügen</button>}
            <button type="button" className="coach-button" onClick={() => lines("## ", "Überschrift")}>Überschrift</button>
            <button type="button" className="coach-button" onClick={() => inline("**", "Text")}><strong>Fett</strong></button>
            <button type="button" className="coach-button" onClick={() => inline("*", "Text")}><em>Kursiv</em></button>
            <button type="button" className="coach-button" onClick={() => lines("- ", "Punkt")}>Liste</button>
            <button type="button" className="coach-button" onClick={insertTable}>Tabelle</button>
          </div>
          </details>
          <label className="coach-field">{!creation && "Trainingstext"}<textarea placeholder={"200 m locker\n4 × 50 m Technik, P 20s"} ref={textarea} aria-label="Trainingstext (Markdown)" rows={creation ? 8 : 11}
            onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.key !== "Enter") return;
              if (event.ctrlKey || event.metaKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
                return;
              }
              if (event.altKey || event.shiftKey) return;
              const { selectionStart, selectionEnd } = event.currentTarget;
              const edit = continueMarkdownLine(draft, selectionStart, selectionEnd);
              if (!edit) return;
              event.preventDefault();
              applyMarkdownEdit(event.currentTarget, edit, update);
          }} value={draft} onChange={(event) => update(event.target.value)} /></label>
        </div>
        {interpret ? <LivePlan text={delayText} raw={shown} check={withReadings(shown, approved)}
          composing={composing || draft !== delayText} onSelect={selectLine}
          onChange={(source, reading) => {
            if (draft !== delayText) return;
            const next = approved.filter((item) => item.source !== source);
            if (reading) next.push(reading);
            setApproved(next);
            setAdoption(null);
            onDirty(draft !== text || JSON.stringify(next) !== JSON.stringify(readings));
          }} /> : <section className="coach-live" aria-label="Vorschau"><div className="coach-live-heading"><strong>Vorschau</strong></div><TrainingText text={delayText} interpret={false} /></section>}
      </div>
      {!creation && canAdopt && <div className="coach-distance-check">
        {canAdopt && frameDirty && <p className="coach-muted">Speichere zuerst die Änderungen am Rahmen, um die Strecke zu übernehmen.</p>}
        {canAdopt && !frameDirty && <label className="coach-check-label"><input type="checkbox" checked={useDistance} onChange={(event) => {
          setAdoption(event.target.checked ? currentVolume : null);
          onDirty(event.target.checked || changed);
        }} />{check.questions.length ? "Zwischensumme " : ""}{distanceLabel(check.total)} als Planumfang übernehmen{volume && ` (bisher ${volume} ${unit})`}</label>}
      </div>}
      {creation && interpret && check.questions.length > 0 && !composing && draft === delayText && <small className="coach-muted">Du kannst den Text schon speichern. Der automatisch berechnete Umfang bleibt offen.</small>}
      {creation && !draft && creation.templates.length > 0 && <details className="coach-templates">
        <summary>Aus früherem Training übernehmen</summary>
        {creation.templates.map(({ label, text }, index) => <button key={index} type="button" className="coach-check-row" onClick={() => {
          update(text);

          requestAnimationFrame(() => textarea.current?.focus());
        }}>{label}</button>)}
      </details>}
      {creation?.settings}
      </div>
      <div className={creation ? "coach-dialog-actions coach-actions" : "coach-actions"}>
        <button className="coach-button coach-button-primary" disabled={disabled}>{creation ? "Speichern" : "Ausarbeitung speichern"}</button>
        {creation ? <button className="coach-button" type="button" onClick={creation.onCancel}>Abbrechen</button> : (changed || text.trim() || useDistance) && <button type="button" className="coach-button" onClick={() => {
          setApproved(readings);
          setAdoption(null);
          setDraft(text);
          setDelayText(text);
          onDirty(false);
          setEditing(!text.trim());
        }}>{changed || useDistance ? "Änderungen verwerfen" : "Schließen"}</button>}
      </div>
    </form>}
    {editing && assistant?.(draft, active, (value, accepted) => {
      const next = matchingReadings(checkTrainingText(value), accepted);
      setApproved(next);
      setAdoption(null);
      setDraft(value);
      onDirty(value !== text || JSON.stringify(next) !== JSON.stringify(readings));
    })}
  </section>;
}
