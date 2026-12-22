import { useState } from "react";
import type { ReactNode } from "react";
import { ArrowDownToLine, Printer } from "lucide-react";
import {
  createGoogleWorkspaceFile, documentSections, downloadFile, makeGoogleDocument, makeGoogleSheetCsv, outputChoices,
} from "./exports";
import type { GoogleIdentity, OutputOptions } from "./exports";
import { TrainingText } from "./TrainingEditor";
import { periodLabel, planKindLabels, sessionLevel, trainingTypeOf } from "./planning";
import { TrainingTypePill } from "./TrainingType";
import type { SeasonPlan, WorkspaceSnapshot } from "./planning";
import type { PrintView } from "./printView";

export const defaultOutput = { overview: true, detail: true, constraints: true };

export function CoachPaper({ plan, options = defaultOutput, annotations = true }: {
  plan: SeasonPlan; options?: OutputOptions; annotations?: boolean;
}) {
  const title = plan.title || planKindLabels[plan.kind];
  const sections = documentSections(plan, options);
  return <article className="coach-paper">
    <header><h2>{title}</h2><p>{[planKindLabels[plan.kind], plan.group, periodLabel(plan)].filter(Boolean).join(" · ")}</p>{sessionLevel(plan) && <TrainingTypePill value={trainingTypeOf(plan)} />}</header>
    {sections.map((section, index) => <section key={index} className={section.markdown ? "coach-rich-section" : undefined}><h3>{section.title}</h3>
      {section.markdown ? <TrainingText text={section.markdown} readings={plan.seriesHints ?? []} interpret={trainingTypeOf(plan) === "swim"} /> :
        section.paragraphs.map((paragraph, part) => <p key={part}>{paragraph}</p>)}
    </section>)}
    {annotations && <section className="coach-paper-notes"><h3>Handschriftliche Notizen</h3><div aria-hidden="true" /></section>}
  </article>;
}

let googleLoader: Promise<GoogleIdentity> | undefined;
function loadGoogle() {
  const identity = window as Window & { google?: GoogleIdentity };
  const existing = identity.google;
  if (existing?.oauth2) return Promise.resolve(existing);
  googleLoader ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      script.remove();
      reject(new Error("Google-Anmeldung konnte nicht geladen werden."));
    };
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => identity.google?.oauth2 ? resolve(identity.google) : fail();
    script.onerror = fail;
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    googleLoader = undefined;
    throw error;
  });
  return googleLoader;
}

export default function CoachDocuments({ workspace, plan, options, setOptions, annotations, setAnnotations, printView, setPrintView, preview, embedded = false }: {
  workspace: WorkspaceSnapshot; plan: SeasonPlan; options: OutputOptions; setOptions: (options: OutputOptions) => void;
  annotations: boolean; setAnnotations: (annotations: boolean) => void;
  printView: PrintView; setPrintView: (view: PrintView) => void; preview: ReactNode; embedded?: boolean;
}) {
  const [google, setGoogle] = useState<GoogleIdentity>();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [link, setLink] = useState("");
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const period = periodLabel(plan);
  const title = plan.title || planKindLabels[plan.kind];
  const html = () => makeGoogleDocument({ ...plan, title }, period, options);
  const csv = () => makeGoogleSheetCsv(workspace);
  const setup = async () => {
    setStatus("");
    setBusy(true);
    try {
      setGoogle(await loadGoogle());
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Google-Anmeldung konnte nicht geladen werden.");
    } finally {
      setBusy(false);
    }
  };
  const exportGoogle = async (target: "docs" | "sheets") => {
    if (!google || !clientId) return;
    setStatus("");
    setLink("");
    setBusy(true);
    try {
      const token = await new Promise<string>((resolve, reject) => {
        google.oauth2.initTokenClient({
          client_id: clientId,
          scope: "https://www.googleapis.com/auth/drive.file",
          callback: (response) => response.access_token ? resolve(response.access_token) : reject(new Error("Google-Anmeldung abgebrochen.")),
          error_callback: () => reject(new Error("Google-Anmeldung fehlgeschlagen.")),
        }).requestAccessToken();
      });
      const result = target === "docs"
        ? await createGoogleWorkspaceFile(token, title, "application/vnd.google-apps.document", "text/html", html())
        : await createGoogleWorkspaceFile(token, workspace.rootPlan.title || "Planübersicht", "application/vnd.google-apps.spreadsheet", "text/csv", csv());
      setLink(result);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Export nach Google Drive fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  };
  return <section className={`${embedded ? "" : "coach-panel "}coach-stack coach-documents`}>
    <h3>Dokumente</h3>
    <div className="coach-document-settings coach-stack">
      <fieldset className="coach-draft">
        <legend>Druckansicht</legend>
        {([ ["plan", "Ausgewählter Plan"], ...(plan.kind === "Mikrozyklus" ? [["week", "Angezeigte Woche"] as const] : []), ["timeline", "Zeitachse"] ] as const).map(([value, label]) =>
          <label key={value} className="coach-check-label"><input type="radio" name="print-view" checked={printView === value} onChange={() => setPrintView(value)} />{label}</label>)}
      </fieldset>
      <fieldset className="coach-draft">
        <legend>Inhalte des ausgewählten Plans</legend>
        {printView === "week" && <small>Diese Auswahl gilt für Plantext und Zeitachse. Die Wochenübersicht zeigt die eingetragenen Termine.</small>}
        {outputChoices.filter(({ key }) => key !== "detail" || plan.blocks.length > 0 || plan.trainingText?.trim()).map(({ key, title }) =>
          <label key={key} className="coach-check-label"><input type="checkbox" checked={options[key]} onChange={(event) => setOptions({ ...options, [key]: event.target.checked })} />{title}</label>)}
        {printView === "plan" && <label className="coach-check-label"><input type="checkbox" checked={annotations} onChange={(event) => setAnnotations(event.target.checked)} />Platz für handschriftliche Notizen im Ausdruck</label>}
        <div className="coach-actions">
          <button className="coach-button" onClick={() => downloadFile(title, "html", "text/html", html())}><ArrowDownToLine size={17} /> HTML herunterladen</button>
          {plan.trainingText?.trim() && <button className="coach-button" onClick={() => downloadFile(title, "md", "text/markdown", plan.trainingText ?? "")}>
            <ArrowDownToLine size={17} /> Ausarbeitung als Markdown
          </button>}
          {google && <button className="coach-button" disabled={busy} onClick={() => void exportGoogle("docs")}>In Google Docs anlegen</button>}
        </div>
      </fieldset>
      <div><button className="coach-button coach-button-primary" onClick={() => window.print()}><Printer size={17} /> Ausgewählte Ansicht drucken / PDF</button></div>
      <fieldset className="coach-draft">
        <legend>Gesamter Planbaum</legend>
        <div className="coach-actions">
          <button className="coach-button" onClick={() => downloadFile(workspace.rootPlan.title, "csv", "text/csv", csv())}><ArrowDownToLine size={17} /> CSV herunterladen</button>
          {google && <button className="coach-button" disabled={busy} onClick={() => void exportGoogle("sheets")}>In Google Sheets anlegen</button>}
        </div>
      </fieldset>
      {clientId && !google && <div><button className="coach-button" disabled={busy} onClick={() => void setup()}>Google-Export aktivieren</button></div>}
      {busy && <p role="status">Google-Export wird vorbereitet …</p>}
      {status && <p className="coach-error" role="status">{status}</p>}
      {link && <a href={link} target="_blank" rel="noreferrer">Datei in Google Drive öffnen</a>}
    </div>
    {preview}
  </section>;
}
