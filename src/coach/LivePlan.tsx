import { useEffect, useRef, useState } from "react";
import { canAsk, complete, formula, sumTerms, validReading, validModelTerms } from "./interpretation";
import type { Reading } from "./interpretation";
import { distanceLabel, localSeriesTerms } from "./series";
import type { DistanceCheck } from "./series";
import { renderTrainingText } from "./markdown";

const url = import.meta.env.VITE_CONVEX_URL;
const memoryKey = "trainerstudio-series-v1";
function loadMemory(): Reading[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(memoryKey) ?? "[]");
    return Array.isArray(saved) ? saved.filter(validReading).slice(0, 60) : [];
  } catch { return []; }
}

async function interpret(passages: string[]) {
  const [{ ConvexHttpClient }, { api }] = await Promise.all([import("convex/browser"), import("../../convex/_generated/api")]);
  return new ConvexHttpClient(url, { logger: false }).action(api.coach.interpret, { passages });
}

type Answer = Reading | "pending" | "unclear" | "failed";

export function LivePlan({ text, check, raw, onChange, onSelect, composing }: {
  text: string; check: DistanceCheck; raw: DistanceCheck; composing: boolean;
  onChange: (source: string, value?: Reading) => void; onSelect: (line: number) => void;
}) {
  const [enabled, setEnabled] = useState(false);
  const [memory, setMemory] = useState(loadMemory);
  const [memoryError, setMemoryError] = useState(false);
  const [answers, setAnswers] = useState(new Map<string, Answer>());
  const [settled, setSettled] = useState("");
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const lines = text.split(/\r?\n/);
  const remembered = new Map(memory.map((row) => [row.source, row]));
  const candidates = [...new Set(check.questions.filter(({ source, localOnly }) => !localOnly && !remembered.has(source) &&
    canAsk(source) && !localSeriesTerms(source) && !answers.has(source)).map(({ source }) => source))].slice(0, 6);
  const key = JSON.stringify(candidates);

  useEffect(() => {
    if (composing) return;
    const timer = setTimeout(() => setSettled(text), 650);
    return () => clearTimeout(timer);
  }, [text, composing]);

  // A request is scoped to the exact passages, never to mutable line numbers.
  // Cache even negative answers until the passage changes or the coach retries.
  useEffect(() => {
    if (!enabled || composing || busy || key === "[]" || !url) return;
    const sources: string[] = JSON.parse(key);
    const timer = setTimeout(async () => {
      if (running.current) return;
      running.current = true;
      setBusy(true);
      const put = (values: Answer[]) => setAnswers((previous) => {
        const next = new Map(previous);
        sources.forEach((source, i) => next.set(source, values[i] ?? "failed"));
        return next;
      });
      put(sources.map(() => "pending"));
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        const result = await Promise.race([interpret(sources), new Promise<never>((_, reject) => {
          timeout = setTimeout(() => reject(new Error("Zeitüberschreitung")), 20000);
        })]);
        put(sources.map((source, i) => {
          const terms = result[i];
          return validModelTerms(source, terms) ? { source, terms, origin: "ai" } : "unclear";
        }));
      } catch {
        put(sources.map(() => "failed"));
      } finally {
        clearTimeout(timeout);
        running.current = false;
        setBusy(false);
      }
    }, 1900);
    return () => clearTimeout(timer);
  }, [key, enabled, text, composing, busy]);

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
  for (const { line, end, source, reason, localOnly } of raw.questions) {
    renderUntil(line - 1);
    cursor = end;
    const approved = check.series.find((row) => row.line === line)?.reading;
    const learned = remembered.get(source);
    const local = localSeriesTerms(source);
    const answer = enabled ? answers.get(source) : undefined;
    const offer = learned ?? (local ? { source, terms: local, origin: "local" as const } : typeof answer === "object" ? answer : undefined);
    const row = approved ?? offer;
    const waiting = composing || (settled !== text && end === lines.length) || !complete(source);
    const label = row?.origin === "memory" ? "Gemerkt" : row?.origin === "ai" ? "KI" : "Lokal";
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
      </> : !waiting ? <small>{answer === "pending" ? "KI liest diese Serie …" :
        answer === "unclear" ? "KI unsicher · nicht gezählt" : answer === "failed" ? "KI nicht erreichbar · nicht gezählt" :
        enabled && !localOnly && canAsk(source) ? "KI wartet auf Schreibpause …" : reason + " · nicht gezählt"}</small> :
        settled === text && <small>Eingabe offen</small>}
      {answer === "failed" && !approved && <button type="button" className="coach-button" onClick={() => {
        setAnswers((old) => { const next = new Map(old); next.delete(source); return next; });
      }}>Erneut versuchen</button>}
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
    {url && (enabled || check.questions.some(({ source, localOnly }) => !localOnly && canAsk(source) && !localSeriesTerms(source))) && <label className="coach-ai-opt">
      <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />
      <span>KI für diesen Entwurf<small>Nur offene Serien nach einer Schreibpause an OpenAI senden. Freitext kann Namen enthalten.</small></span>
    </label>}
    {memoryError && <p role="status">Die Schreibweise konnte nicht lokal gespeichert werden.</p>}
  </section>;
}
