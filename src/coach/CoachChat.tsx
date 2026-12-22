import { useRef, useState } from "react";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../convex/_generated/api";
import { calendarText, blocksToMarkdown, normalizePlan, planKindLabels, sessionLevel, trainingTypeOf } from "./planning";
import { TrainingText } from "./TrainingEditor";
import { LivePlan } from "./LivePlan";
import { checkTrainingText } from "./markdown";
import { matchingReadings, withReadings } from "./series";
import type { Reading } from "./interpretation";
import { applyMarkdownEdit, continueMarkdownLine } from "./markdownEditing";
import type { SeasonPlan, WorkspaceSnapshot } from "./planning";
import { contextForChat, forChat, trainingBlockTitle } from "./assistantContext";
import { acceptAssistantRewrite, newAssistantIssues, reviewAssistantDraft } from "./assistantReview";

type Message = { role: "user" | "assistant"; text: string };
type Suggestion = { base: WorkspaceSnapshot; original: SeasonPlan; draft: SeasonPlan };
const url = import.meta.env.VITE_CONVEX_URL;
const editable = {
  title: "Planname", goal: "Ziel", constraints: "Rahmenbedingungen", dates: "Termine",
  start: "Start", end: "Ende", sessions: "Einheiten pro Woche",
  weeklyVolume: "Umfang", volumeUnit: "Umfangseinheit",
} as const;
type Field = keyof typeof editable;


export default function CoachChat({ workspace, plan, onApply, valid, embedded = false, trainingDraft, trainingReadings = [], onApplyTraining }: {
  workspace: WorkspaceSnapshot;
  plan: SeasonPlan;
  onApply: (plan: SeasonPlan) => void;
  valid: (plan: SeasonPlan) => boolean;
  embedded?: boolean;
  trainingDraft?: string;
  trainingReadings?: Reading[];
  onApplyTraining?: (text: string, readings: Reading[]) => void;
}) {
  const [history, setHistory] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [error, setError] = useState("");
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [suggestionReadings, setSuggestionReadings] = useState<Reading[]>([]);
  const [originalVersion, setOriginalVersion] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const suggestionEditor = useRef<HTMLTextAreaElement>(null);
  const suggestionDetails = useRef<HTMLDetailsElement>(null);
  const [selected, setSelected] = useState<Field[]>([]);
  const [includeTraining, setIncludeTraining] = useState(true);
  const fields = suggestion ? (Object.keys(editable) as Field[]).filter((key) => suggestion.original[key] !== suggestion.draft[key]) : [];
  const changedTraining = Boolean(suggestion && sessionLevel(plan) &&
    (suggestion.original.trainingText ?? "") !== (suggestion.draft.trainingText ?? ""));
  let proposed = plan;
  if (suggestion) {
    proposed = { ...plan };
    for (const field of fields) if (selected.includes(field)) proposed[field] = suggestion.draft[field];
    if (changedTraining && includeTraining) {
      proposed.trainingText = suggestion.draft.trainingText ?? "";
      delete proposed.seriesHints;
    }
  }
  const stale = Boolean(suggestion && (suggestion.base !== workspace ||
    (onApplyTraining && suggestion.original.trainingText !== trainingDraft)));

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!url || busy || !draft.trim()) return;
    const message = draft.trim();
    const previous = history.slice(-8);
    setHistory([...previous, { role: "user", text: message }]);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const client = new ConvexHttpClient(url, { logger: false });
      const currentPlan = onApplyTraining ? { ...plan, trainingText: trainingDraft ?? "" } : plan;
      const duration = onApplyTraining && plan.slot?.duration ? `Verfügbare Zeit: ${plan.slot.duration} Minuten.` : "";
      const workingPlan = onApplyTraining && suggestion && !stale ? { ...currentPlan, trainingText: suggestion.draft.trainingText ?? "" } : currentPlan;
      const requestPlan = duration ? { ...workingPlan, constraints: [workingPlan.constraints, duration].filter(Boolean).join("\n") } : workingPlan;
      const hierarchy = contextForChat(workspace);
      const result = await client.action(api.coach.suggest, { message, history: previous, plan: forChat(requestPlan), hierarchy });
      const parsed = normalizePlan(result.plan);
      const highlightLines = new Set(calendarText({ dates: "", seasonHighlights: plan.seasonHighlights ?? [] }).split("\n"));
      parsed.dates = parsed.dates.split(/\r?\n/).filter((line) => !highlightLines.has(line.trim())).join("\n");
      const textOf = (candidate: SeasonPlan) => {
        const [first, ...others] = candidate.blocks;
        return first?.title === trainingBlockTitle && !others.length ? first.detail :
          blocksToMarkdown(candidate.blocks.map(({ title, dates, focus, detail }) => ({ title, dates, focus, detail, individualNote: "" })));
      };
      let trainingText = textOf(parsed);
      let original: string | null = null;
      if (onApplyTraining) {
        const readings = suggestion && !stale ? suggestionReadings : trainingReadings;
        // Existing user passages are left alone, including open interpretations.
        const { repairable: newIssues, protectedSources } = newAssistantIssues(trainingText, workingPlan.trainingText ?? "", readings);
        if (trainingText !== (workingPlan.trainingText ?? "") && newIssues.length) {
          setRepairing(true);
          const passages = newIssues.slice(0, 4).map(({ source, reason }) => `${reason}:\n${source.slice(0, 500)}`).join("\n\n");
          const instruction = `Überarbeite ausschließlich die Schreibweise des vorhandenen Trainingstextes, damit der Interpreter die folgenden Stellen lesen kann:\n${passages}\n\nErhalte Reihenfolge, Wiederholungen, Aufgaben, Pausen, Intensitäten und optionale oder unklare Angaben. Erfinde keine fehlenden Strecken oder Zeiten. Schreibe jede Serie auf eine eigene Zeile; wenn Runden unterschiedliche Teilserien enthalten, schreibe die Runden in der ursprünglichen Reihenfolge einzeln aus. Lass unauflösbare Angaben unverändert. Gib keine Gesamtsumme im Text an.`.slice(0, 4000);
          try {
            const repaired = await client.action(api.coach.suggest, { message: instruction, history: [],
              plan: forChat({ ...requestPlan, trainingText }), hierarchy });
            const candidate = normalizePlan(repaired.plan);
            const revised = textOf(candidate);
            if (acceptAssistantRewrite(trainingText, revised, readings, protectedSources)) {
              original = trainingText;
              trainingText = revised;
            }
          } catch { /* Keep the first suggestion if the notation retry fails. */ }
          setRepairing(false);
        }
      }
      setHistory((current) => [...current, { role: "assistant", text: result.reply }]);
      if (!suggestion || stale) setSuggestionReadings(trainingReadings);
      setOriginalVersion(original);
      setSuggestion({ base: workspace, original: currentPlan, draft: { ...parsed, trainingText } });
      setSelected(Object.keys(editable) as Field[]);
      setIncludeTraining(true);
    } catch {
      setError("Die KI-Anfrage ist fehlgeschlagen.");
      setDraft(message);
      setHistory(previous);
    } finally {
      setRepairing(false);
      setBusy(false);
    }
  };

  const suggestionText = suggestion?.draft.trainingText ?? "";
  const suggestionCheck = checkTrainingText(suggestionText);
  const acceptedReadings = matchingReadings(suggestionCheck, suggestionReadings);
  const review = reviewAssistantDraft(suggestionText, acceptedReadings);
  const selectSuggestionLine = (line: number) => {
    if (suggestionDetails.current) suggestionDetails.current.open = true;
    requestAnimationFrame(() => {
      const field = suggestionEditor.current;
      if (!field) return;
      const before = field.value.split("\n").slice(0, line - 1);
      const start = before.join("\n").length + (line > 1 ? 1 : 0);
      const end = field.value.indexOf("\n", start);
      field.focus();
      field.setSelectionRange(start, end === -1 ? field.value.length : end);
    });
  };

  if (onApplyTraining) return <div className="coach-assistant-workspace" aria-label="Trainingsplanassistent">
    <div className="coach-assistant-request">
      <h3>Dein Auftrag</h3>
      <p className="coach-muted">Beschreibe dein Ziel. Der Assistent berücksichtigt den aktuellen Entwurf und den Plankontext.</p>
      {!url ? <p>Der Assistent ist hier nicht eingerichtet.</p> : <form className="coach-stack" onSubmit={(event) => void send(event)}>
        <label className="coach-field">Was möchtest du planen oder ändern?<textarea rows={4} value={draft} maxLength={4000} placeholder="Zum Beispiel: Schnelligkeit mit Puppe als Schwerpunkt" onChange={(event) => setDraft(event.target.value)} /></label>
        <div className="coach-assistant-presets" aria-label="Auftrag auswählen">
          <button type="button" className="coach-button" onClick={() => setDraft("Schlage eine passende Schwimmeinheit für diesen Plan vor.")}>Einheit vorschlagen</button>
          <button type="button" className="coach-button" onClick={() => setDraft("Überarbeite das vorhandene Training und erkläre die wichtigsten Änderungen.")}>Training verbessern</button>
          <button type="button" className="coach-button" onClick={() => setDraft("Setze die methodische Technikreihe anhand der bisherigen Pläne fort. Benenne offene Annahmen.")}>Technikreihe fortsetzen</button>
        </div>
        <button className="coach-button coach-button-primary" disabled={busy || !draft.trim()}>{busy ? repairing ? "Schreibweise wird geprüft …" : "Vorschlag wird erstellt …" : suggestion ? "Vorschlag weiter bearbeiten" : "Vorschlag erstellen"}</button>
      </form>}
      <details className="coach-assistant-context"><summary>Verwendeter Kontext und Datenschutz</summary>
        <p>Der aktuelle Entwurf, übergeordnete und benachbarte Pläne sowie bis zu fünf weitere frühere Schwimmeinheiten derselben Gruppe. Ohne Gruppe werden weitere Einheiten desselben Plans berücksichtigt. Persönliche Notizen bleiben lokal. Diese Inhalte und dein Auftrag werden an OpenAI gesendet.</p>
        <ul>{contextForChat(workspace).subplans.filter(({ plan: item }) => item.kind === "Trainingseinheit" && item.start && item.start < plan.start && (!plan.group || item.group === plan.group))
          .sort((a, b) => b.plan.start.localeCompare(a.plan.start)).slice(0, 5).map(({ id, plan: item }) => <li key={id}>{[item.start, item.title].filter(Boolean).join(" · ")}</li>)}</ul>
      </details>
      {error && <p role="alert" className="coach-error">{error}</p>}
    </div>
    <div className="coach-assistant-results" aria-live="polite">
      <div className="coach-assistant-result-heading"><h3>{suggestion ? "Vorschlag" : "Aktueller Entwurf"}</h3>
        {suggestion && <span className="coach-muted">Noch nicht übernommen</span>}</div>
      {busy ? <p className="coach-muted">{repairing ? "Offene Schreibweisen werden geprüft …" : "Der Vorschlag wird erstellt …"}</p> : suggestion ? <>
          {suggestionText === (suggestion.original.trainingText ?? "") && <p>Der Vorschlag enthält keine Änderung am Trainingstext.</p>}
          <LivePlan text={suggestionText} raw={suggestionCheck} check={withReadings(suggestionCheck, acceptedReadings)} composing={composing}
            onSelect={selectSuggestionLine} onChange={(source, reading) => setSuggestionReadings((current) => {
              const next = current.filter((item) => item.source !== source);
              return reading ? [...next, reading] : next;
            })} />
          {review.statedTotals.length > 0 && <p className="coach-assistant-notice" role="status">{review.check.questions.length
            ? "Die Gesamtsumme im Text ist nicht vollständig geprüft: Im Vorschlag sind Strecken offen."
            : review.statedTotals.some((total) => total !== review.check.total)
              ? "Die Gesamtsumme im Text weicht von der berechneten Strecke ab."
              : "Die Gesamtsumme im Text berücksichtigt nur erkannte Strecken; unbezifferte Bestandteile bitte prüfen."}</p>}
          <details ref={suggestionDetails} className="coach-assistant-edit"><summary>Vorschlag als Text bearbeiten</summary>
            <label className="coach-field">Trainingstext<textarea ref={suggestionEditor} rows={8} value={suggestionText}
              onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
              onChange={(event) => setSuggestion({ ...suggestion, draft: { ...suggestion.draft, trainingText: event.target.value } })}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
                const field = event.currentTarget;
                const edit = continueMarkdownLine(field.value, field.selectionStart, field.selectionEnd);
                if (!edit) return;
                event.preventDefault();
                applyMarkdownEdit(field, edit, (value) => setSuggestion((current) => current && { ...current, draft: { ...current.draft, trainingText: value } }));
              }} /></label>
          </details>
          {history.filter((message) => message.role === "assistant").slice(-1).map((message, index) => <p className="coach-assistant-reply" key={index}>{message.text}</p>)}
          {originalVersion && <details><summary>Automatisch umformuliert · ursprünglichen Vorschlag vergleichen</summary>
            <p className="coach-muted">Bitte prüfe, ob die Umformulierung deine Absicht und die Reihenfolge erhält.</p>
            <TrainingText text={originalVersion} readings={suggestionReadings} interpret />
            <button type="button" className="coach-button" onClick={() => {
              setSuggestion({ ...suggestion, draft: { ...suggestion.draft, trainingText: originalVersion } }); setOriginalVersion(null);
            }}>Ursprünglichen Vorschlag wiederherstellen</button>
          </details>}
          {stale && <p role="alert">Der Plan oder Trainingstext wurde seit der Anfrage geändert. Bitte erstelle einen neuen Vorschlag.</p>}
          <div className="coach-actions"><button type="button" className="coach-button coach-button-primary" disabled={stale} onClick={() => {
            onApplyTraining(suggestionText, acceptedReadings); setSuggestion(null);
          }}>In den Editor übernehmen</button><button type="button" className="coach-button" onClick={() => setSuggestion(null)}>Verwerfen</button></div>
          {trainingDraft?.trim() && <details><summary>Bisheriger Entwurf</summary><TrainingText text={trainingDraft} readings={trainingReadings} interpret /></details>}
      </> : trainingDraft?.trim() ? <div className="coach-assistant-preview"><TrainingText text={trainingDraft} readings={trainingReadings} interpret /></div> :
        <p className="coach-muted">Hier erscheint dein Trainingsvorschlag.</p>}
    </div>
  </div>;

  return <section className={embedded ? "coach-stack" : "coach-panel"}>
    <h2>Planungsassistent</h2>
    {!embedded && <p className="coach-muted">{planKindLabels[plan.kind]} · {plan.title || "Unbenannter Plan"}</p>}
    {!url ? <p>KI ist hier nicht eingerichtet.</p> : <>
      <div className="coach-chat-log" aria-live="polite">
        {history.map((message, index) => <p key={index} data-role={message.role}>{message.text}</p>)}
        {busy && <p>Vorschlag wird erstellt …</p>}
      </div>
      {error && <p role="alert" className="coach-error">{error}</p>}
      {suggestion && (fields.length > 0 || changedTraining) && <section className="coach-suggestion">
        <h3>Vorgeschlagene Änderungen</h3>
        {fields.map((field) => <div key={field}>
          <label className="coach-check-label"><input type="checkbox" checked={selected.includes(field)} onChange={(event) =>
            setSelected(event.target.checked ? [...selected, field] : selected.filter((item) => item !== field))} />{editable[field]}</label>
          <div className="coach-compare">
            <p><strong>Bisher</strong>{plan[field] || "—"}</p>
            <label className="coach-field">Vorschlag<textarea rows={2} value={suggestion.draft[field]}
              onChange={(event) => setSuggestion({ ...suggestion, draft: { ...suggestion.draft, [field]: event.target.value } })} /></label>
          </div>
        </div>)}
        {changedTraining && <div>
          <label className="coach-check-label"><input type="checkbox" checked={includeTraining} onChange={(event) => setIncludeTraining(event.target.checked)} />Trainingsausarbeitung</label>
          <div className="coach-compare coach-training-compare">
            <div><strong>Bisher</strong><TrainingText text={plan.trainingText || "—"} interpret={trainingTypeOf(plan) === "swim"} /></div>
            <div><strong>Vorschau</strong><TrainingText text={suggestion.draft.trainingText || "—"} interpret={trainingTypeOf(suggestion.draft) === "swim"} /></div>
          </div>
          <label className="coach-field">Vorgeschlagener Trainingstext (Markdown)<textarea rows={5}
            value={suggestion.draft.trainingText ?? ""} onChange={(event) => setSuggestion({ ...suggestion, draft: { ...suggestion.draft, trainingText: event.target.value } })}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
              const field = event.currentTarget;
              const edit = continueMarkdownLine(field.value, field.selectionStart, field.selectionEnd);
              if (!edit) return;
              event.preventDefault();
              applyMarkdownEdit(field, edit, (value) => setSuggestion((current) => current && { ...current, draft: { ...current.draft, trainingText: value } }));
            }} /></label>
        </div>}
        {stale && <p role="alert">Der Plan wurde seit der Anfrage geändert. Bitte frage erneut.</p>}
        {!stale && !valid(proposed) && <p role="alert">Prüfe die Datumsangaben im Vorschlag.</p>}
        <div className="coach-actions">
          <button className="coach-button coach-button-primary" disabled={stale || !(fields.some((field) => selected.includes(field)) || (changedTraining && includeTraining)) || !valid(proposed)}
            onClick={() => { onApply(proposed); setSuggestion(null); }}>Auswahl übernehmen</button>
          <button className="coach-button" onClick={() => setSuggestion(null)}>Verwerfen</button>
        </div>
      </section>}
      <form className="coach-stack" onSubmit={(event) => void send(event)}>
        <label className="coach-field">Frage oder Arbeitsauftrag<textarea rows={3} value={draft} maxLength={4000} onChange={(event) => setDraft(event.target.value)} /></label>
        <div><button className="coach-button coach-button-dark" disabled={busy || !draft.trim()}>Plan an KI senden</button></div>
      </form>
    </>}
  </section>;
}
