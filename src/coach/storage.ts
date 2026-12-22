import { hasSeasonWeeks, readWorkspace, serializeWorkspace, weeklySeasonRange } from "./planning";
import type { WorkspaceSnapshot } from "./planning";

const prefix = "trainerstudio-project-v2:";
const legacyKey = "trainerstudio-poc-plan-v1";
export type Project = { id: string; workspace: WorkspaceSnapshot; saved: string | null; unsaved?: boolean };

export function loadProjects() {
  const projects: Project[] = [];
  let failed = false;
  try {
    const ids = Object.keys(localStorage).filter((key) => key.startsWith(prefix));
    for (const key of ids) {
      const saved = localStorage.getItem(key);
      if (!saved) continue;
      try {
        const source = JSON.parse(saved);
        const project: Project = { id: key.slice(prefix.length), workspace: readWorkspace(source), saved };
        projects.push(project);
        const plans = [source.rootPlan ?? source.plan ?? source, ...(Array.isArray(source.subplans) ? source.subplans.map((node: { plan: unknown }) => node.plan) : [])];
        const obsolete = plans.some((plan) => plan && (
          Object.hasOwn(plan, "sport") || (hasSeasonWeeks(plan) && (
            weeklySeasonRange(plan).start !== plan.start || weeklySeasonRange(plan).end !== plan.end
          )) || (plan.kind === "Makrozyklus" && (
            ["sessions", "weeklyVolume", "volumeUnit", "microcycleDays", "loadZone", "loadGuidance", "trainingDays"]
              .some((field) => Object.hasOwn(plan, field))
          ))
        ));
        if ((obsolete || (Array.isArray(source.subplans) && source.subplans.length !== project.workspace.subplans.length)) && !saveProject(project)) {
          project.unsaved = true;
          failed = true;
        }
      } catch {
        failed = true;
      }
    }
    const legacy = localStorage.getItem(legacyKey);
    if (legacy && !localStorage.getItem(prefix + "legacy")) {
      try {
        const project: Project = { id: "legacy", workspace: readWorkspace(JSON.parse(legacy)), saved: null };
        projects.push(project);
        // Keep the original until the migrated copy has been written.
        if (saveProject(project)) localStorage.removeItem(legacyKey);
        else {
          project.unsaved = true;
          failed = true;
        }
      } catch {
        failed = true;
      }
    }
  } catch {
    failed = true;
  }
  return { projects, failed };
}

export function saveProject(project: Project) {
  const key = prefix + project.id;
  try {
    if (localStorage.getItem(key) !== project.saved) return false;
    const saved = serializeWorkspace(project.workspace);
    localStorage.setItem(key, saved);
    project.saved = saved;
    return true;
  } catch {
    return false;
  }
}

export function removeProject(project: Project) {
  const key = prefix + project.id;
  try {
    if (localStorage.getItem(key) !== project.saved) return false;
    // A surviving v1 copy must not cause a deleted migration to reappear.
    if (project.id === "legacy") localStorage.removeItem(legacyKey);
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
