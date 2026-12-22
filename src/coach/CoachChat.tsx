import { useState } from "react";
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../convex/_generated/api";
import { calendarText, blocksToMarkdown, normalizePlan, planKindLabels, sessionLevel, trainingTypeOf } from "./planning";
import { TrainingText } from "./TrainingEditor";
import { applyMarkdownEdit, continueMarkdownLine } from "./markdownEditing";
import type { PlanNode, SeasonPlan, WorkspaceSnapshot } from "./planning";

type Message = { role: "user" | "assistant"; text: string };
type Suggestion = { base: WorkspaceSnapshot; original: SeasonPlan; draft: SeasonPlan };
const trainingBlockTitle = "Trainingsausarbeitung (Markdown)";
const url = import.meta.env.VITE_CONVEX_URL;
const editable = {
  title: "Planname", goal: "Ziel", constraints: "Rahmenbedingungen", dates: "Termine",
  start: "Start", end: "Ende", sessions: "Einheiten pro Woche",
  weeklyVolume: "Umfang", volumeUnit: "Umfangseinheit",
} as const;
type Field = keyof typeof editable;

function forChat(plan: SeasonPlan) {
  const { adjustments, individualNote, loadZone, loadGuidance, slot, planWeek, trainingText, seriesHints, trainingDays, seasonHighlights, mesoPhase, phaseWindows, trainingType, volumeMode, customizedWeek, ...shared } = plan;
  // Athlete-specific corrections and legacy private notes stay local.
  void adjustments;
  void slot;
  void planWeek;
  void individualNote;
  void loadZone;
  void loadGuidance;
  void seriesHints;
  void trainingDays;
  void seasonHighlights;
  void mesoPhase;
  void phaseWindows;
  void trainingType;
  void volumeMode;
  void customizedWeek;
  return { ...shared, dates: calendarText(plan), blocks: sessionLevel(plan)
    ? [{ title: trainingBlockTitle, dates: "", focus: "", detail: trainingText ?? "", individualNote: "" }]
    : shared.blocks.map(({ loadZone: _loadZone, ...block }) => ({ ...block, individualNote: "" })) };
}

function contextForChat(workspace: WorkspaceSnapshot) {
  const { rootPlan, subplans, activeNodeId } = workspace;
  const byId = new Map(subplans.map((node) => [node.id, node]));
  const active = byId.get(activeNodeId);
  const related = new Set<PlanNode>();
  if (active) {
    for (let node: PlanNode | undefined = active; node; node = byId.get(node.parentId)) related.add(node);
    const siblings = subplans.filter((node) => node.parentId === active.parentId)
      .sort((a, b) => a.plan.start.localeCompare(b.plan.start));
    const index = siblings.indexOf(active);
    for (const node of siblings.slice(Math.max(0, index - 1), index + 2)) related.add(node);
  }
  for (const node of subplans.filter((node) => node.parentId === activeNodeId).slice(0, 30)) related.add(node);
  return { root: forChat(rootPlan), subplans: [...related].map((node) => ({ ...node, plan: forChat(node.plan) })), activeNodeId };
}

export default function CoachChat({ workspace, plan, onApply, valid, embedded = false }: {
  workspace: WorkspaceSnapshot;
  plan: SeasonPlan;
  onApply: (plan: SeasonPlan) => void;
  valid: (plan: SeasonPlan) => boolean;
  embedded?: boolean;
}) {
  const [history, setHistory] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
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
  const stale = Boolean(suggestion && suggestion.base !== workspace);

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!url || busy || !draft.trim()) return;
    const message = draft.trim();
    const previous = history.slice(-8);
    setHistory([...previous, { role: "user", text: message }]);
    setDraft("");
    setBusy(true);
    setError("");
    setSuggestion(null);
    try {
      const client = new ConvexHttpClient(url, { logger: false });
      const result = await client.action(api.coach.suggest, { message, history: previous, plan: forChat(plan), hierarchy: contextForChat(workspace) });
      const parsed = normalizePlan(result.plan);
      const highlightLines = new Set(calendarText({ dates: "", seasonHighlights: plan.seasonHighlights ?? [] }).split("\n"));
      parsed.dates = parsed.dates.split(/\r?\n/).filter((line) => !highlightLines.has(line.trim())).join("\n");
      const [first, ...others] = parsed.blocks;
      const trainingText = first?.title === trainingBlockTitle && !others.length
        ? first.detail
        : blocksToMarkdown(parsed.blocks.map(({ title, dates, focus, detail }) => ({ title, dates, focus, detail, individualNote: "" })));
      setHistory((current) => [...current, { role: "assistant", text: result.reply }]);
      setSuggestion({ base: workspace, original: plan, draft: { ...parsed, trainingText } });
      setSelected(Object.keys(editable) as Field[]);
      setIncludeTraining(true);
    } catch {
      setError("Die KI-Anfrage ist fehlgeschlagen.");
      setDraft(message);
      setHistory(previous);
    } finally {
      setBusy(false);
    }
  };

  return <section className={embedded ? "coach-stack" : "coach-panel"}>
    <h2>KI zum Plan befragen</h2>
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
