import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import CoachChat from "./CoachChat";
import type { SeasonPlan, WorkspaceSnapshot } from "./planning";
import type { Reading } from "./interpretation";

export default function TrainingAssistantDialog({ open, onClose, workspace, plan, draft, readings, onApply }: {
  open: boolean; onClose: () => void; workspace: WorkspaceSnapshot; plan: SeasonPlan;
  draft: string; readings: Reading[]; onApply: (text: string, readings: Reading[]) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const previous = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open]);
  return <dialog ref={ref} className="coach-creation-dialog coach-assistant-dialog" aria-labelledby="training-assistant-title"
    onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="coach-dialog-heading coach-section-heading">
      <div><h2 id="training-assistant-title">Trainingsplanassistent</h2>
        <p className="coach-muted">{[plan.title || "Trainingseinheit", plan.start, plan.group, plan.slot?.duration && `${plan.slot.duration} Min.`].filter(Boolean).join(" · ")}</p></div>
      <button className="coach-icon-button" type="button" aria-label="Assistent schließen" onClick={onClose}><X size={18} /></button>
    </div>
    <CoachChat embedded workspace={workspace} plan={plan} onApply={() => {}} valid={() => true}
      trainingDraft={draft} trainingReadings={readings} onApplyTraining={(text, accepted) => { onApply(text, accepted); onClose(); }} />
  </dialog>;
}
