import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowDownToLine, ArrowLeft, Check, ChevronDown, ChevronRight, Pencil, Plus, Printer, Redo2, Trash2, Undo2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import {
  newPlanId, acceptsLooseSessions, alignSeasonWeeks, ensureMesoWeeks, fitsMesoWeek, isAutomaticWeek, isEmptyAutomaticWeek, hasSeasonWeeks, clearMacroTrainingFields, blockedText, dayValue, branchNodes, calendarText, frequencyLabel, dateLabel, emptyPlan, nextPlanKind,
  automaticSessionVolume, hasTrainingPlan, periodIssue, periodLabel, planKindLabels, readWorkspace, sessionLevel, shortDateLabel, trainingTypeLabels, trainingTypeOf,
} from "../coach/planning";
import type { PlanNode, SeasonPlan, WorkspaceSnapshot } from "../coach/planning";
import { downloadJson } from "../coach/exports";
import { loadProjects, removeProject, saveProject } from "../coach/storage";
import type { Project } from "../coach/storage";
import { calendarRange } from "../coach/calendar";
import { MacroPlanner } from "../coach/MacroPlanner";
import CoachCalendar from "../coach/CoachCalendar";
import { ChildWizard, CreationDialog, Field, ProjectWizard, SeasonWeekField } from "../coach/CreationDialog";
import WeeklyOverview from "../coach/WeeklyOverview";
import { PlanWeekDialog } from "../coach/PlanWeekDialog";
import { updatePlanWeek } from "../coach/planWeek";
import { calendarWeek, destinations, draftSeason, localDay, placeSessions } from "../coach/quickPlanning";
import NewTraining from "../coach/NewTraining";
import { Placement } from "../coach/Placement";
import SessionEditor from "../coach/SessionEditor";
import CoachDocuments, { CoachPaper, defaultOutput } from "../coach/CoachDocuments";
import { defaultPrintView } from "../coach/printView";
import type { PrintView } from "../coach/printView";
import ActionMenu from "../coach/ActionMenu";
import { TrainingTypeField, TrainingTypePill } from "../coach/TrainingType";
import "../styles/coach.css";

const CoachChat = lazy(() => import("../coach/CoachChat"));
const titleOf = (plan: SeasonPlan) => plan.title.trim() || planKindLabels[plan.kind];
const rootId = "root";
const sample: SeasonPlan = {
  ...emptyPlan, title: "Beispiel · Nachwuchsgruppe", group: "Nachwuchsgruppe",
  start: "2027-01-04", end: "2027-06-27", goal: "Technik und Abläufe im Team festigen.",
  sessions: "3", dates: "Vereinswettkampf · 20. März 2027\nRegionales Treffen · 12.–13. Juni 2027\nTermin für Teamtest offen",
};

export default function CoachPage() {
  const [{ projects: initialProjects, failed }] = useState(loadProjects);
  const [projects, setProjects] = useState(initialProjects);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [showProjectWizard, setShowProjectWizard] = useState(false);
  const [quick, setQuick] = useState<"single" | null>(null);
  const [message, setMessage] = useState("");
  const [historyTarget, setHistoryTarget] = useState<HTMLDivElement | null>(null);
  const project = projects.find((item) => item.id === projectId);
  const unsavedTraining = useRef(new Set<string>());
  const confirmLeave = () => {
    if (!unsavedTraining.current.size) return true;
    if (!window.confirm("Ungespeicherte Änderungen verwerfen?")) return false;
    unsavedTraining.current.clear();
    return true;
  };

  useEffect(() => {
    document.title = "Trainingswerkstatt";
    if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
    const warn = (event: BeforeUnloadEvent) => {
      if (!unsavedTraining.current.size) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const addWorkspace = (workspace: WorkspaceSnapshot) => {
    const next: Project = { id: newPlanId(), workspace: ensureMesoWeeks(alignSeasonWeeks(workspace)), saved: null };
    next.unsaved = !saveProject(next);
    if (next.unsaved) setMessage("Der Plan konnte nicht im Browser gespeichert werden. Sichere ihn als JSON.");
    setProjects((current) => [...current, next]);
    if (!next.unsaved) setMessage("");
    setQuick(null);
    setProjectId(next.id);
    setShowProjectWizard(false);
  };
  const save = (workspace: WorkspaceSnapshot, target = project) => {
    if (!target) return;
    const updated = { ...target, workspace };
    updated.unsaved = !saveProject(updated);
    setMessage(updated.unsaved ? "Der Browser konnte die Änderung nicht sichern. Prüfe, ob der Plan in einem anderen Tab geöffnet ist, und sichere diese Fassung als JSON." : "");
    setProjects((current) => current.map((item) => item.id === updated.id ? updated : item));
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      const workspace = readWorkspace(JSON.parse(await file.text()));
      setMessage("");
      addWorkspace(workspace);
    } catch {
      setMessage("Die JSON-Datei enthält keine gültige Planung.");
    }
  };
  const deleteProject = (item: Project) => {
    if (!window.confirm(`„${titleOf(item.workspace.rootPlan)}“ mit allen Unterplänen löschen?`)) return;
    if (!removeProject(item)) {
      setMessage("Die Planung konnte nicht gelöscht werden. Lade die Projektliste neu, wenn ein anderer Tab sie geändert hat.");
      return;
    }
    setProjects((current) => current.filter(({ id }) => id !== item.id));
    if (project?.id === item.id) setProjectId(null);
    setMessage("");
  };

  return <div className="coach-app">
    <header className="coach-header">
      <Link to="/" className="coach-home" aria-label="Zur Homepage" onClick={(event) => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && !confirmLeave()) event.preventDefault(); }}><span className="coach-home-mark">F</span>Trainingswerkstatt</Link>
      {project && <div className="coach-actions"><div ref={setHistoryTarget} className="coach-actions" role="group" aria-label="Vorhabenaktionen" />
        <button className="coach-button" onClick={() => { if (confirmLeave()) setProjectId(null); }}><ArrowLeft size={16} /> Vorhaben</button></div>}
    </header>
    {message && <div className="coach-status" role="status">{message}
      {project?.unsaved && <button className="coach-button" onClick={() => downloadJson(project.workspace)}>JSON sichern</button>}
    </div>}
    {project ? <CoachWorkspace key={project.id} workspace={project.workspace} historyTarget={historyTarget} save={save} onDraftCopy={addWorkspace} confirmLeave={confirmLeave} onTrainingDirty={(dirty, key = "text") => { if (dirty) unsavedTraining.current.add(key); else unsavedTraining.current.delete(key); }} /> :
      <main className="coach-library">
        <div className="coach-library-heading"><h1>Trainingsplanung</h1>
          <div className="coach-actions">

            <button className="coach-button" onClick={() => addWorkspace(draftSeason(sample, localDay(), true))}>Beispiel öffnen</button>
            <label className="coach-file-label"><ArrowDownToLine size={17} /> JSON importieren
              <input aria-label="JSON importieren" type="file" accept=".json,application/json" onChange={(event) => {
                void importFile(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }} />
            </label>
          </div>
        </div>
        <section className="coach-entry" aria-label="Neu planen">
          <button onClick={() => setQuick("single")}><Plus size={19} /> Training planen</button>
          <button onClick={() => setShowProjectWizard(true)}><Plus size={19} /> Saison planen</button>
        </section>
        {quick === "single" && <NewTraining library={projects.filter((item) => acceptsLooseSessions(item.workspace.rootPlan))}
          onCancel={() => setQuick(null)} onCreate={(workspace, id) => {
            const target = projects.find((item) => item.id === id);
            if (!target) return addWorkspace(workspace);
            save(workspace, target);
            setQuick(null);
            setProjectId(id);
          }} />}
        {failed && <p role="status" className="coach-error">Einige lokale Daten konnten nicht gelesen oder übernommen werden.</p>}
        {showProjectWizard && <ProjectWizard onCancel={() => setShowProjectWizard(false)}
          onCreate={(workspace) => {
            setMessage("");
            addWorkspace(workspace);
          }} />}
        <section aria-labelledby="coach-projects">
          <h2 id="coach-projects">Meine Vorhaben</h2>
          {projects.length === 0 && <p>Deine Planungen werden in diesem Browser gespeichert.</p>}
          <ul className="coach-projects">{projects.map((item) => {
            const plan = item.workspace.rootPlan;
            const units = item.workspace.subplans;
            const loose = !plan.start && !plan.end && units.length > 0 && units.every((node) => node.plan.kind === "Trainingseinheit");
            const subtitle = loose ? (units.length === 1 ? units[0]!.plan.title : units.length + " Einheiten") :
              [plan.group, planKindLabels[plan.kind], periodLabel(plan)].filter(Boolean).join(" · ");
            return <li key={item.id}>
              <button className="coach-project-open" onClick={() => { setMessage(item.unsaved ? "Für dieses Vorhaben gibt es Änderungen, die der Browser nicht sichern konnte. Sichere diese Fassung als JSON." : ""); setProjectId(item.id); }}>
                <strong>{titleOf(plan)}</strong><small>{subtitle}</small>
              </button>
              <button className="coach-icon-button" aria-label={`„${titleOf(plan)}“ sichern`} onClick={() => downloadJson(item.workspace)}><ArrowDownToLine size={17} /></button>
              <button className="coach-icon-button" aria-label={`„${titleOf(plan)}“ löschen`} onClick={() => deleteProject(item)}><Trash2 size={17} /></button>
            </li>;
          })}</ul>
        </section>
      </main>}
  </div>;
}

type DirtyHandler = (dirty: boolean, key?: string) => void;

function useDraftGuard(onDirty: DirtyHandler, key: string, dirty: boolean) {
  useEffect(() => {
    onDirty(dirty, key);
    return () => onDirty(false, key);
  }, [dirty, key, onDirty]);
}

function CoachWorkspace({ workspace, historyTarget, save, onDraftCopy, confirmLeave, onTrainingDirty }: {
  workspace: WorkspaceSnapshot; save: (snapshot: WorkspaceSnapshot) => void;
  historyTarget: HTMLDivElement | null;
  onDraftCopy: (snapshot: WorkspaceSnapshot) => void;
  confirmLeave: () => boolean; onTrainingDirty: DirtyHandler;
}) {
  const { rootPlan, subplans, activeNodeId } = workspace;
  const active = subplans.find((node) => node.id === activeNodeId);
  const plan = active?.plan ?? rootPlan;
  const parent = active ? subplans.find((item) => item.id === active.parentId)?.plan ?? rootPlan : undefined;
  const children = subplans.filter((node) => node.parentId === activeNodeId);
  const occupied = new Set(subplans.map((node) => node.parentId));
  const mesoFrame = plan.kind === "Makrozyklus" ? calendarRange(plan) : null;
  const byId = new Map(subplans.map((node) => [node.id, node]));
  const levels: { id: string; selectedChild: PlanNode; plan: SeasonPlan; children: PlanNode[] }[] = [];
  for (let cursor = active; cursor; cursor = byId.get(cursor.parentId)) {
    const id = cursor.parentId;
    levels.unshift({ id, selectedChild: cursor, plan: byId.get(id)?.plan ?? rootPlan, children: subplans.filter((node) => node.parentId === id) });
  }
  const kind = nextPlanKind[plan.kind];
  const canDraftSeason = plan.kind === "Jahresplan" || plan.kind === "Saisonplan" || (!active && plan.kind === "Mehrjahresplanung");
  const needsDraftCopy = Boolean(active || subplans.some((node) => node.plan.kind !== "Trainingseinheit"));
  const [offset, setOffset] = useState(() => {
    const today = localDay();
    const sessionDates = subplans.filter(({ plan }) => plan.kind === "Trainingseinheit" && plan.start).map(({ plan }) => dayValue(plan.start)).sort((a,b) => a-b);
    const start = dayValue(rootPlan.start) || sessionDates[0] || today;
    const end = dayValue(rootPlan.end) || sessionDates.at(-1) || today;
    const initial = (sessionLevel(plan) || plan.kind === "Mikrozyklus") && plan.start ? dayValue(plan.start) : Math.max(start, Math.min(today, end));
    return (calendarWeek(initial).start - calendarWeek(today).start) / 7;
  });
  const [treeOpen, setTreeOpen] = useState(false);
  const [moveTo, setMoveTo] = useState("");
  const options = active?.parentId === rootId && plan.kind === "Trainingseinheit" ? destinations(workspace, plan) : [];
  const [tab, setTab] = useState("plan");
  const [printOptions, setPrintOptions] = useState(defaultOutput);
  const [printAnnotations, setPrintAnnotations] = useState(true);
  const [printView, setPrintView] = useState<PrintView>("plan");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [showSeasonDraft, setShowSeasonDraft] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [wizardDate, setWizardDate] = useState("");
  const [, setWriting] = useState(false);
  const [editBasics, setEditBasics] = useState(false);
  const [editorRevision, setEditorRevision] = useState(0);
  const activeSection = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(() => new Set([rootId, activeNodeId, ...levels.map(({ id }) => id)]));
  const treeRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const tree = treeRef.current;
    const selected = tree?.querySelector("[aria-current=true]");
    if (!tree || !selected) return;
    const viewport = tree.getBoundingClientRect();
    const row = selected.getBoundingClientRect();
    if (row.bottom > viewport.bottom) tree.scrollTop += row.bottom - viewport.bottom + 12;
    if (row.top < viewport.top) tree.scrollTop -= viewport.top - row.top + 12;
  }, [activeNodeId]);
  const undo = useRef<WorkspaceSnapshot[]>([]);
  const redo = useRef<WorkspaceSnapshot[]>([]);
  // Edit fields use controlled drafts and commit one history entry per deliberate action.
  const commit = (next: WorkspaceSnapshot) => {
    undo.current = [...undo.current.slice(-39), workspace];
    redo.current = [];
    save(ensureMesoWeeks(alignSeasonWeeks(next)));
  };
  function historyStep(from: WorkspaceSnapshot[], to: WorkspaceSnapshot[]) {
    if (!from.length || !confirmLeave()) return;
    const previous = from.pop();
    if (!previous) return;
    to.push(workspace);
    setWriting(false);
    setEditorRevision((revision) => revision + 1);
    setShowWizard(false);
    setEditBasics(false);
    save(previous);
  }
  const replacePlan = (next: SeasonPlan) => {
    const updated = clearMacroTrainingFields(next);
    const changedMeso = next.kind === "Mesoplan" && (plan.start !== next.start || plan.end !== next.end);
    const nodes = subplans.filter((node) => !changedMeso || node.parentId !== activeNodeId || !isEmptyAutomaticWeek(node, occupied)).map((node) => {
      if (node.id === activeNodeId) return { ...node, plan: updated };
      if (!hasSeasonWeeks(plan) || node.parentId !== activeNodeId || node.plan.kind !== "Makrozyklus") return node;
      const start = node.plan.start && node.plan.start === plan.start && next.start && next.start < plan.start ? next.start : node.plan.start;
      const end = node.plan.end && node.plan.end === plan.end && next.end && next.end > plan.end ? next.end : node.plan.end;
      return start === node.plan.start && end === node.plan.end ? node : { ...node, plan: { ...node.plan, start, end } };
    });
    commit({ ...workspace, rootPlan: active ? rootPlan : updated, subplans: nodes });
  };
  const expandAncestors = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current).add(id);
      for (let cursor = byId.get(id); cursor; cursor = byId.get(cursor.parentId)) next.add(cursor.parentId);
      return next;
    });
  };
  const select = (id: string) => {
    if (id === activeNodeId || !confirmLeave()) return false;
    setTreeOpen(false);
    setMoveTo("");
    setWriting(false);
    expandAncestors(id);
    setShowWizard(false);
    setEditBasics(false);
    save({ ...workspace, activeNodeId: id });
    return true;
  };
  const selectFromCalendar = (id: string) => {
    if (id === activeNodeId && tab !== "plan" && !confirmLeave()) return;
    if (id !== activeNodeId && !select(id)) return;
    setTreeOpen(false);
    const selected = byId.get(id)?.plan;
    if (selected?.kind === "Mikrozyklus" && selected.start) {
      setOffset((calendarWeek(dayValue(selected.start)).start - calendarWeek(localDay()).start) / 7);
    }
    if (tab !== "plan") setTab("plan");
    requestAnimationFrame(() => {
      activeSection.current?.scrollIntoView({ block: "nearest" });
      activeSection.current?.focus({ preventScroll: true });
    });
  };
  const switchView = (view: string) => {
    if (view === tab || !confirmLeave()) return;
    setTreeOpen(false);
    setWriting(false);
    if (view === "Dokumente") setPrintView(defaultPrintView(plan));
    setTab(view);
    setShowWizard(false);
  };
  const openWizard = (date = "") => {
    if (!confirmLeave()) return;
    setEditorRevision((value) => value + 1);
    setWizardDate(date);
    setShowWizard(true);
  };
  const createChildren = (updatedParent: SeasonPlan, drafts: SeasonPlan[]) => {
    const nodes = drafts.map((draft) => ({ id: newPlanId(), parentId: activeNodeId, plan: draft }));
    const first = nodes[0];
    if (!first) return;
    expandAncestors(activeNodeId);
    setShowWizard(false);
    const previous = active ? subplans.map((node) => node.id === activeNodeId ? { ...node, plan: updatedParent } : node) : subplans;
    commit({ rootPlan: active ? rootPlan : updatedParent, subplans: [...previous, ...nodes], activeNodeId: first.id });
    requestAnimationFrame(() => activeSection.current?.focus({ preventScroll: true }));
  };
  const copy = () => {
    if (!active || !confirmLeave()) return;
    setWriting(false);
    const branch = branchNodes(subplans, active.id);
    const ids = new Map(branch.map((node) => [node.id, newPlanId()]));
    const copies = branch.map((node) => {
      const draft = node.plan;
      return { id: ids.get(node.id)!, parentId: ids.get(node.parentId) ?? node.parentId,
        plan: { ...draft, title: node === active ? titleOf(draft) + " · Kopie" : draft.title } };
    });
    setShowWizard(false);
    commit({ ...workspace, subplans: [...subplans, ...copies], activeNodeId: copies[0]!.id });
  };
  const removeNode = (node: PlanNode) => {
    const branch = branchNodes(subplans, node.id);
    const suffix = branch.length > 1 ? ` und ${branch.length - 1} Unterpläne` : "";
    if (!window.confirm(`„${titleOf(node.plan)}“${suffix} löschen?`)) return;
    if (!confirmLeave()) return;
    setWriting(false);
    const ids = new Set(branch.map(({ id }) => id));
    setShowWizard(false);
    commit({ ...workspace, subplans: subplans.filter((item) => !ids.has(item.id)),
      activeNodeId: ids.has(activeNodeId) ? node.parentId : activeNodeId });
  };
  const renderBranch = (id: string, branchPlan: SeasonPlan): ReactNode => {
    const nodes = subplans.filter((node) => node.parentId === id)
      .sort((a, b) => (a.plan.start || "9999").localeCompare(b.plan.start || "9999"));
    const isOpen = expanded.has(id);
    const label = titleOf(branchPlan);
    const kind = branchPlan.kind === "Trainingseinheit" && byId.get(id)?.parentId === rootId
      ? "Noch nicht zugeordnet" : planKindLabels[branchPlan.kind];
    const description = [label, branchPlan.kind === "Trainingseinheit" ? trainingTypeLabels[trainingTypeOf(branchPlan)] : "", hasTrainingPlan(branchPlan) ? "Trainingsplan vorhanden" : "", kind, branchPlan.start || branchPlan.end ? periodLabel(branchPlan) : ""].filter(Boolean).join(" · ");
    return <li key={id}>
      <div className="coach-tree-entry">
        {nodes.length ? <button className="coach-tree-toggle" aria-expanded={isOpen}
          aria-label={`Unterpläne von ${titleOf(branchPlan)}`} onClick={() => setExpanded((current) => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
          })}>{isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}</button> : <span />}
        <button className="coach-tree-node" aria-current={id === activeNodeId ? "true" : undefined}
          aria-label={description} title={description} onClick={() => selectFromCalendar(id)}>
          <span className="coach-tree-label"><span className="coach-tree-name">{label}</span>{hasTrainingPlan(branchPlan) && <Check size={14} className="coach-tree-check" aria-hidden="true" />}</span>
          {branchPlan.kind === "Trainingseinheit" && branchPlan.start &&
            <time dateTime={branchPlan.start}>{shortDateLabel(branchPlan.start)}</time>}
        </button>
      </div>
      {nodes.length > 0 && isOpen && <ul>{nodes.map((node) => renderBranch(node.id, node.plan))}</ul>}
    </li>;
  };
  const weekScopeId = sessionLevel(plan) ? active?.parentId ?? rootId : activeNodeId;
  const weekScope = byId.get(weekScopeId)?.plan ?? rootPlan;
  const templatePlan = templateId === rootId ? rootPlan : templateId ? byId.get(templateId)?.plan : undefined;
  const weekSpan = calendarRange(weekScope);
  const firstWeek = weekSpan ? calendarWeek(weekSpan.start).start : -Infinity;
  const lastWeek = weekSpan ? calendarWeek(weekSpan.end).start : Infinity;
  const todayWeek = calendarWeek(localDay()).start;
  const visibleOffset = (Math.min(lastWeek, Math.max(firstWeek, todayWeek + offset * 7)) - todayWeek) / 7;
  const weeklyView = <WeeklyOverview key={weekScopeId} workspace={workspace} scopeId={weekScopeId} scope={weekScope}
    offset={visibleOffset} setOffset={setOffset}
    embedded
    onEditTemplate={() => { if (confirmLeave()) setTemplateId(weekScopeId); }}
    onSelect={selectFromCalendar} onDelete={removeNode}
    onCommit={(snapshot, single) => {
      commit(single ? snapshot : { ...snapshot, activeNodeId });
      if (single) {
        setTab("plan");
        expandAncestors(snapshot.activeNodeId);
        const entry = snapshot.subplans.find((node) => node.id === snapshot.activeNodeId);
        if (entry?.plan.start) setOffset((calendarWeek(dayValue(entry.plan.start)).start - calendarWeek(localDay()).start) / 7);
      }
    }} />;

  const diagramId = sessionLevel(plan) ? weekScopeId : activeNodeId;
  const diagramPlan = sessionLevel(plan) ? weekScope : plan;
  const diagramChildren = subplans.filter((node) => node.parentId === diagramId);
  const printContent = (view: PrintView, configured: boolean) => view === "week" ?
    <div className="coach-paper coach-print-week"><WeeklyOverview workspace={workspace} scopeId={weekScopeId} scope={weekScope}
      offset={visibleOffset} setOffset={() => {}} onEditTemplate={() => {}} onCommit={() => {}} onSelect={() => {}} onDelete={() => {}} readOnly /></div> :
    <><CoachPaper plan={plan} options={configured ? printOptions : defaultOutput} annotations={view === "plan" && (configured ? printAnnotations : true)} />
      {view === "timeline" && <section className="coach-paper coach-print-timeline"><h3>Zeitachse · {titleOf(diagramPlan)}</h3>
        <CoachCalendar plan={diagramPlan} children={diagramChildren} ownDates={[calendarText(diagramPlan), ...(diagramId === rootId ? subplans : branchNodes(subplans, diagramId).slice(1)).map((node) => calendarText(node.plan))]}
          nearbyDates={levels.map(({ plan }) => blockedText(plan))} onSelect={() => {}} onAdd={() => {}} readOnly />
      </section>}
    </>;
  const effectivePrintView: PrintView = tab === "Dokumente" ? printView : defaultPrintView(plan);

  const issue = periodIssue(plan, parent);
  const displayTab = tab === "plan" ? "Plan" : tab;
  return <main className="coach-workspace">
    {historyTarget && createPortal(<>
      <button className="coach-icon-button" disabled={!undo.current.length} aria-label="Rückgängig" title="Rückgängig" onClick={() => historyStep(undo.current, redo.current)}><Undo2 size={18} /></button>
      <button className="coach-icon-button" disabled={!redo.current.length} aria-label="Wiederholen" title="Wiederholen" onClick={() => historyStep(redo.current, undo.current)}><Redo2 size={18} /></button>
      <ActionMenu label="Vorhaben sichern" items={[
        { label: "JSON mit persönlichen Daten", onSelect: () => downloadJson(workspace) },
      ]} />
    </>, historyTarget)}
    <div className="coach-layout">
      <button className="coach-button coach-tree-mobile" aria-expanded={treeOpen} onClick={() => setTreeOpen(!treeOpen)}>Planbaum <ChevronDown size={16} /></button>
      <nav className={treeOpen ? "coach-tree coach-panel is-open" : "coach-tree coach-panel"} aria-label="Planhierarchie" ref={treeRef}>
        <div className="coach-tree-heading"><h2>Planbaum</h2><small>{subplans.length + 1} {subplans.length ? "Pläne" : "Plan"}</small></div>
        <ul>{renderBranch(rootId, rootPlan)}</ul>
      </nav>
      <div className="coach-workspace-main">
        {issue && <p className="coach-error" role="status">{issue}</p>}
        <div key={activeNodeId} className="coach-stack">
          <section className="coach-panel coach-current" aria-label={displayTab} ref={activeSection} tabIndex={-1}>
            <div className="coach-node-heading"><div><small>{planKindLabels[plan.kind]}</small><h1>{titleOf(plan)}</h1>
              <p>{[plan.group, periodLabel(plan)].filter(Boolean).join(" · ")}</p></div>
              {tab === "plan" ? <div className="coach-actions">
                <button className="coach-button" type="button" aria-haspopup="dialog" onClick={() => { if (confirmLeave()) { setEditorRevision((value) => value + 1); setEditBasics(true); } }}><Pencil size={16} /> Bearbeiten</button>
                {acceptsLooseSessions(plan) && plan.kind !== "Mikrozyklus" && <button className="coach-button"
                  onClick={() => { if (confirmLeave()) setTemplateId(activeNodeId); }}>Planwoche</button>}
                <ActionMenu label="Aktionen" items={[
                  { label: "Drucken & exportieren", onSelect: () => switchView("Dokumente") },
                  ...(import.meta.env.VITE_CONVEX_URL && !sessionLevel(plan) ? [{ label: "Planungsassistent", onSelect: () => switchView("KI & Ideen") }] : []),
                  ...(active && !isAutomaticWeek(active) ? [{ label: "Duplizieren", onSelect: copy }, { label: "Löschen", onSelect: () => removeNode(active), destructive: true }] : []),
                ]} />
              </div> : <button className="coach-button" onClick={() => switchView("plan")}>Zurück zum Plan</button>}
            </div>
            {tab === "plan" && <>{plan.goal && <p className="coach-goal">{plan.goal}</p>}<PlanFacts plan={plan} /></>}
            {tab === "plan" && active && options.length > 0 && <div className="coach-actions">
              <Placement options={options} value={moveTo || rootId} onChange={setMoveTo} />
              <button className="coach-button" disabled={!options.some(({ id }) => id === moveTo)} onClick={() => {
                if (!confirmLeave()) return;
                setWriting(false);
                setEditorRevision((value) => value + 1);
                commit(placeSessions(workspace, [{ plan, destination: moveTo, id: active.id }], () => newPlanId()));
                setMoveTo("");
              }}>Zuordnen</button>
            </div>}
          {tab === "plan" && <>
            {plan.kind === "Mikrozyklus" && weeklyView}
            {kind && plan.kind !== "Mikrozyklus" && <div className="coach-stack" aria-labelledby="coach-calendar-heading">
              <div className="coach-section-heading">
                <h3 id="coach-calendar-heading">Kalender</h3>
                <div className="coach-actions">
                <button className="coach-button" type="button" onClick={() => window.print()}><Printer size={16} /> Zeitachse drucken</button>
                {canDraftSeason && <button className="coach-button coach-button-primary"
                  onClick={() => { if (confirmLeave()) { setEditorRevision((value) => value + 1); setShowSeasonDraft(true); } }}>{kind === "Makrozyklus" ? "Makrozyklen planen" : "Saisonentwurf planen"}</button>}
                {kind !== "Makrozyklus" && kind !== "Mikrozyklus" && <button className="coach-button" onClick={() => openWizard()}><Plus size={18} />
                  {kind === "Mesoplan" ? "Mesozyklen planen" : kind === "Trainingseinheit" ? "Training planen" : planKindLabels[kind] + " anlegen"}</button>}
                </div>
              </div>
              <CoachCalendar plan={plan} children={children}
                ownDates={[calendarText(plan), ...(active ? branchNodes(subplans, active.id).slice(1) : subplans).map((node) => calendarText(node.plan))]}
                nearbyDates={levels.map((level) => calendarText(level.plan))} onSelect={selectFromCalendar} onAdd={openWizard} />
              {showSeasonDraft && <ProjectWizard hasSessions={!needsDraftCopy && subplans.length > 0}
                initialPlan={plan} asCopy={needsDraftCopy}
                manual={kind === "Makrozyklus"}
                existingMacros={children.filter(({ plan }) => plan.kind === "Makrozyklus").map(({ plan }) => plan)}
                onCancel={() => setShowSeasonDraft(false)} onCreate={(snapshot) => {
                setShowSeasonDraft(false);
                if (needsDraftCopy) onDraftCopy({ ...snapshot, rootPlan: { ...snapshot.rootPlan, title: titleOf(plan) + " · Entwurf" } });
                else {
                  const existingIds = new Set(subplans.map((node) => node.id));
                  const ids = new Map(snapshot.subplans.map(({ id }) => [id, existingIds.has(id) ? newPlanId() : id]));
                  commit({ rootPlan: snapshot.rootPlan, activeNodeId: rootId, subplans: [...subplans, ...snapshot.subplans.map((node) =>
                    ({ ...node, id: ids.get(node.id)!, parentId: ids.get(node.parentId) ?? rootId }))] });
                }
              }} />}
              {showWizard && mesoFrame ? <MacroPlanner plan={plan} frame={mesoFrame} asCopy={false}
                meso={{
                  existing: children.filter((node) => node.plan.kind === "Mesoplan"),
                  children: subplans.filter((node) => !isEmptyAutomaticWeek(node, occupied) &&
                    children.some((parent) => parent.plan.kind === "Mesoplan" && parent.id === node.parentId)),
                  events: [...new Map([...levels.flatMap(({ plan }) => plan.seasonHighlights ?? []), ...(plan.seasonHighlights ?? [])]
                    .map((event) => [JSON.stringify([event.title, event.start, event.end]), event])).values()],
                }}
                onCancel={() => setShowWizard(false)} onCreate={(snapshot) => {
                  setShowWizard(false);
                  const oldPhases = children.filter((node) => node.plan.kind === "Mesoplan");
                  const mesoIds = new Set(oldPhases.map(({ id }) => id));
                  const nextPhases = snapshot.subplans.map((node) => ({ ...node, parentId: activeNodeId }));
                  const retained = subplans.flatMap((node) => {
                    if (mesoIds.has(node.id)) return [];
                    if (!mesoIds.has(node.parentId)) return [node];
                    const previous = oldPhases.find(({ id }) => id === node.parentId)!;
                    const unchanged = nextPhases.find(({ id, plan }) =>
                      id === previous.id && plan.start === previous.plan.start && plan.end === previous.plan.end);
                    if (unchanged) return [node];
                    if (isEmptyAutomaticWeek(node, occupied)) return [];
                    const target = nextPhases.find(({ plan }) => fitsMesoWeek(node.plan, plan));
                    return [target ? { ...node, parentId: target.id } : node];
                  });
                  commit({ ...workspace, subplans: [...retained, ...nextPhases] });
                }} /> : showWizard && kind === "Trainingseinheit" ? <NewTraining workspace={workspace} frame={plan}
                initialDate={wizardDate} fixedParent={activeNodeId} onCancel={() => setShowWizard(false)}
                onCreate={(snapshot) => { setShowWizard(false); commit(snapshot); }} /> : showWizard && <ChildWizard parent={plan} siblings={children.filter((child) => child.plan.kind === kind)}
                grandparent={parent} inheritedDates={levels.map((level) => blockedText(level.plan)).filter(Boolean).join("\n")}
                onCancel={() => setShowWizard(false)} onCreate={createChildren} />}
            </div>}
            {sessionLevel(plan) && <SessionEditor key={`${editorRevision}:${activeNodeId}`} plan={plan} workspace={workspace}
              onDirty={(dirty) => { setWriting(dirty); onTrainingDirty(dirty); }} onSave={replacePlan} />}
          </>}
          {tab === "KI & Ideen" && <Suspense fallback={<p>KI-Ansicht wird geladen …</p>}><CoachChat embedded workspace={workspace} plan={plan} onApply={replacePlan}
            valid={(draft) => [draft.start, draft.end].every((value) => !value || Boolean(dateLabel(value))) && !periodIssue(draft, parent)} /></Suspense>}
          {tab === "Dokumente" && <CoachDocuments embedded workspace={workspace} plan={plan} options={printOptions} setOptions={setPrintOptions}
            annotations={printAnnotations} setAnnotations={setPrintAnnotations} printView={printView} setPrintView={setPrintView}
            preview={printContent(printView, true)} />}
          </section>
        </div>
      </div>
    </div>
    {templatePlan && templateId && <PlanWeekDialog key={templateId} workspace={workspace} plan={templatePlan} scopeId={templateId}
      onClose={() => setTemplateId(null)} onSave={(entries) => {
        if (templateId === rootId) commit({ ...workspace, rootPlan: updatePlanWeek(rootPlan, entries) });
        else commit({ ...workspace, subplans: subplans.map((node) => node.id === templateId ?
          { ...node, plan: updatePlanWeek(node.plan, entries) } : node) });
        setTemplateId(null);
      }} />}
    {editBasics && <FrameEditor key={`${editorRevision}:${activeNodeId}`} onDirty={onTrainingDirty} plan={plan} parent={parent}
      automaticWeek={Boolean(active && isAutomaticWeek(active))} childPlans={children.filter((node) => !isEmptyAutomaticWeek(node, occupied))}
      onClose={() => setEditBasics(false)} onSave={(draft) => { setEditBasics(false); setShowWizard(false); replacePlan(draft); }} />}
    <div className="coach-print-only">{printContent(effectivePrintView, tab === "Dokumente")}</div>
  </main>;
}

function PlanFacts({ plan }: { plan: SeasonPlan }) {
  const dates = nextPlanKind[plan.kind] ? "" : calendarText(plan);
  const macro = plan.kind === "Makrozyklus";
  const frequency = sessionLevel(plan) || macro ? "" : frequencyLabel(plan);
  if (!sessionLevel(plan) && !dates && !frequency && (macro || !plan.weeklyVolume) && !plan.constraints) return null;
  return <div className="coach-facts">
    {sessionLevel(plan) && <TrainingTypePill value={trainingTypeOf(plan)} />}
    {!macro && plan.weeklyVolume && !(sessionLevel(plan) && automaticSessionVolume(plan) && plan.trainingText?.trim()) && <span>{plan.weeklyVolume} {plan.volumeUnit}</span>}
    {frequency && <span>{frequency}</span>}
    {(dates || plan.constraints) && <details><summary>{dates ? "Kalender" : "Notizen"}</summary>
      {dates && <p>{dates}</p>}{plan.constraints && <p>{plan.constraints}</p>}
    </details>}
  </div>;
}

function frameFields(plan: SeasonPlan) {
  const { adjustments, trainingText, seriesHints, ...fields } = plan;
  return fields;
}

function FrameEditor({ onDirty, plan, parent, childPlans, onSave, onClose, automaticWeek }: {
  childPlans: PlanNode[]; onDirty: DirtyHandler; plan: SeasonPlan; parent: SeasonPlan | undefined;
  automaticWeek: boolean; onSave: (plan: SeasonPlan) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState(plan);
  const dirty = JSON.stringify(frameFields(draft)) !== JSON.stringify(frameFields(plan));
  useDraftGuard(onDirty, "frame", dirty);
  const single = sessionLevel(draft);
  const macro = draft.kind === "Makrozyklus";
  const affected = (hasSeasonWeeks(draft) || draft.kind === "Mesoplan") && (draft.start !== plan.start || draft.end !== plan.end) &&
    childPlans.some(({ plan }) => (draft.start && plan.start && plan.start < draft.start) ||
      (draft.end && plan.end && plan.end > draft.end));
  const problem = periodIssue(draft, parent) || (affected ? "Der neue Zeitraum schließt bestehende Unterpläne aus." : "");
  const invalid = Boolean(problem && (draft.start !== plan.start || draft.end !== plan.end));
  const cancel = () => { if (!dirty || window.confirm("Ungespeicherte Änderungen verwerfen?")) onClose(); };
  return <CreationDialog title="Basisdaten bearbeiten" context={planKindLabels[plan.kind]} onCancel={cancel}>
    <form className="coach-dialog-form" onSubmit={(event) => {
      event.preventDefault();
      if (!invalid) onSave({ ...plan, ...frameFields(draft), ...(automaticWeek && dirty ? { customizedWeek: true } : {}) });
    }}>
      <div className="coach-dialog-body coach-stack">
        <Field label={single ? "Titel/Ort" : "Name"} value={draft.title} onChange={(title) => setDraft({ ...draft, title })} />
        {single ? <TrainingTypeField value={trainingTypeOf(draft)} onChange={(trainingType) => setDraft({ ...draft, trainingType,
          ...(draft.slot ? { slot: { ...draft.slot, trainingType } } : {}),
          ...(trainingType !== "swim" && automaticSessionVolume(draft) ? { weeklyVolume: "", volumeUnit: "", volumeMode: "manual" as const } : {}) })} /> : <>
          {!macro && <Field label="Gruppe oder Person" value={draft.group} onChange={(group) => setDraft({ ...draft, group })} />}
          {automaticWeek ? <p className="coach-muted">Der Zeitraum dieser Woche ergibt sich aus der Mesophase.</p> : hasSeasonWeeks(draft) ? <div className="coach-fields">
            <SeasonWeekField value={draft.start} onChange={(start) => setDraft({ ...draft, start })} />
            <SeasonWeekField end value={draft.end} onChange={(end) => setDraft({ ...draft, end })} />
          </div> : <div className="coach-fields">
            <Field label="Start" type="date" value={draft.start} onChange={(start) => setDraft({ ...draft, start })} />
            <Field label="Ende" type="date" value={draft.end} onChange={(end) => setDraft({ ...draft, end })} />
          </div>}
          {problem && <p role="status" className="coach-error">{problem}</p>}
          <Field label={draft.kind === "Jahresplan" || draft.kind === "Saisonplan" ? "Saisonziele" : macro ? "Schwerpunkt" : "Ziel"} rows={2} value={draft.goal} onChange={(goal) => setDraft({ ...draft, goal })} />
          {plan.dates && <Field label="Bisherige Termine" rows={2} value={draft.dates} onChange={(dates) => setDraft({ ...draft, dates })} />}
          {plan.constraints && <Field label="Bisherige Notizen" rows={2} value={draft.constraints} onChange={(constraints) => setDraft({ ...draft, constraints })} />}
        </>}
      </div>
      <div className="coach-dialog-actions coach-actions">
        <button className="coach-button coach-button-primary" disabled={invalid}>Speichern</button>
        <button type="button" className="coach-button" onClick={cancel}>Abbrechen</button>
      </div>
    </form>
  </CreationDialog>;
}
