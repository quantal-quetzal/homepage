import { newPlanId, calendarText, frequencyLabel, planKindLabels, sessionLevel, serializeWorkspace, trainingTypeLabels, trainingTypeOf } from "./planning";
import { renderPlainTrainingText, renderTrainingText } from "./markdown";
import type { SeasonPlan, WorkspaceSnapshot } from "./planning";

type GoogleTokenResponse = { access_token?: string; error?: string; error_description?: string };
type GoogleTokenClient = { requestAccessToken: (options?: { prompt?: string }) => void };
export type GoogleIdentity = { oauth2: { initTokenClient: (options: { client_id: string; scope: string; callback: (response: GoogleTokenResponse) => void; error_callback?: (error: { message?: string }) => void }) => GoogleTokenClient } };

export async function createGoogleWorkspaceFile(accessToken: string, name: string, targetMimeType: string, sourceMimeType: string, content: string) {
  const boundary = `coach-${newPlanId()}`;
  const metadata = JSON.stringify({ name, mimeType: targetMimeType });
  const body = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n--${boundary}\r\nContent-Type: ${sourceMimeType}; charset=UTF-8\r\n\r\n${content}\r\n--${boundary}--`;
  const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": `multipart/related; boundary=${boundary}` },
    body,
  });
  const result = await response.json() as { id?: string; webViewLink?: string; error?: { message?: string } };
  if (!response.ok || !result.id) throw new Error(result.error?.message ?? "Google Drive konnte die Datei nicht erstellen.");
  return result.webViewLink ?? `https://drive.google.com/open?id=${result.id}`;
}

export function downloadFile(title: string, extension: string, type: string, content: string) {
  const file = new Blob([content], { type });
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${title.trim().replace(/[^\p{L}\p{N}-]+/gu, "-") || "trainingsplanung"}.${extension}`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const downloadJson = (workspace: WorkspaceSnapshot) => downloadFile(
  workspace.rootPlan.title, "json", "application/json", serializeWorkspace(workspace, 2) + "\n",
);

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character] ?? character);

export const outputChoices = [
  { key: "overview", title: "Planübersicht" },
  { key: "detail", title: "Trainingsinhalte" },
  { key: "constraints", title: "Termine & Rahmenbedingungen" },
] as const;
export type OutputOptions = Record<(typeof outputChoices)[number]["key"], boolean>;

export function documentSections(plan: SeasonPlan, options: OutputOptions) {
  const components: { title: string; paragraphs: string[]; markdown?: string }[] = [];
  if (options.overview) {
    components.push({ title: "Ziel", paragraphs: [plan.goal].filter(Boolean) });
  }
  if (options.detail) {
    if (plan.trainingText?.trim()) components.push({ title: "Trainingsausarbeitung", paragraphs: [], markdown: plan.trainingText });
    for (const block of plan.blocks) {
      components.push({
        title: block.title || "Trainingsinhalt",
        paragraphs: [block.focus, block.detail, block.dates]
          .filter((value): value is string => typeof value === "string" && value !== ""),
      });
    }
  }
  if (options.constraints) {
    const volumeLabel = sessionLevel(plan) ? "Geplanter Umfang" : "Richtwert Wochenumfang";
    components.push({
      title: "Rahmen",
      paragraphs: [
        frequencyLabel(plan),
        plan.weeklyVolume && `${volumeLabel} · ${plan.weeklyVolume} ${plan.volumeUnit}`.trim(),
        calendarText(plan),
        plan.constraints,
      ].filter((value): value is string => typeof value === "string" && value !== ""),
    });
  }
  return components.filter((section) => section.markdown || section.paragraphs.length > 0);
}

export function makeGoogleDocument(plan: SeasonPlan, period: string, options: OutputOptions) {
  const text = (value: string) => escapeHtml(value).replaceAll("\n", "<br>");
  const sections = documentSections(plan, options).map(({ title, paragraphs, markdown }) =>
    `<h2>${text(title)}</h2>${markdown ? trainingTypeOf(plan) === "swim" ? renderTrainingText(markdown, plan.seriesHints) : renderPlainTrainingText(markdown) : paragraphs.map((paragraph) => `<p>${text(paragraph)}</p>`).join("")}`);
  const type = trainingTypeOf(plan);
  const pill = sessionLevel(plan) ? `<span class="coach-type-pill" data-type="${type}">${text(trainingTypeLabels[type])}</span>` : "";
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${text(plan.title)}</title><style>.coach-series-row { display: grid; grid-template-columns: auto minmax(0, 1fr) 3.5em 7.5em 4.5em; align-items: baseline; gap: .6em; padding: .5em 0; border-bottom: 1px solid #ccc; font-variant-numeric: tabular-nums; } .coach-series-intensity, .coach-series-timing, .coach-series-row b { text-align: right; } .coach-series-intensity, .coach-series-timing { font-size: .9em; } .coach-distance { text-align: right; } .coach-type-pill { display:inline-block; padding:.18em .55em; border:1px solid #86a898; border-radius:999px; background:#e8f4ec; color:#285643; font-size:.8em; font-weight:bold } .coach-type-pill[data-type=strength] { border-color:#b7a4cc; background:#f0eafa; color:#604779 } .coach-type-pill[data-type=other] { border-color:#b7bcb3; background:#f0f1ee; color:#4c554d }</style></head><body><h1>${text(plan.title)}</h1><p>${text([planKindLabels[plan.kind], plan.group, period].filter(Boolean).join(" · "))}</p>${pill}${sections.join("")}</body></html>`;
}

function csvCell(value: string) {
  // CSV consumers may interpret trainer-entered text as a formula.
  const text = /^[\s\uFEFF]*[=+@-]/.test(value) || /^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function makeGoogleSheetCsv({ rootPlan, subplans }: WorkspaceSnapshot) {
  const rows = [["ID", "Übergeordnete ID", "Ebene", "Plan", "Art", "Gruppe", "Start", "Ende", "Ziel", "Einheiten pro Woche", "Planumfang", "Einheit", "Termine", "Rahmen", "Inhalt", "Schwerpunkt", "Ausarbeitung"]];
  for (const { id, parentId, plan } of [{ id: "root", parentId: "", plan: rootPlan }, ...subplans]) {
    const summary = [id, parentId, planKindLabels[plan.kind], plan.title, sessionLevel(plan) ? trainingTypeLabels[trainingTypeOf(plan)] : "", plan.group, plan.start, plan.end, plan.goal, plan.sessions || plan.trainingDays?.length.toString() || "", plan.weeklyVolume, plan.volumeUnit, calendarText(plan), plan.constraints, "", "", plan.trainingText ?? ""];
    rows.push(summary);
    for (const block of plan.blocks) rows.push([id, parentId, "", "", "", "", "", "", "", "", "", "", block.dates, "", block.title, block.focus, block.detail]);
  }
  return "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
