import { calendarText, emptyPlan, periodLabel, planKindLabels } from "./planning";
import type { SeasonPlan } from "./planning";

const url = import.meta.env.VITE_CONVEX_URL;
export const draftAiAvailable = Boolean(url);

export async function suggestDraftText(context: SeasonPlan, slots: SeasonPlan[], mode: "focus" | "session") {
  if (!url || !slots.length) return [];
  const blocks = slots.slice(0, 14).map((slot, index) => ({
    title: `Entwurf ${index + 1}`,
    dates: [periodLabel(slot), calendarText(slot)].filter(Boolean).join(" · "),
    focus: `${planKindLabels[slot.kind]} · ${slot.title}`,
    detail: slot.goal,
    individualNote: "",
  }));
  const plan = {
    ...emptyPlan, kind: mode === "session" ? "Trainingseinheit" as const : "Jahresplan" as const,
    title: mode === "session" ? "Vorschläge für Trainingseinheiten" : "Schwerpunkte für einen Saisonentwurf",
    goal: context.goal, constraints: context.constraints,
    start: context.start, end: context.end, dates: calendarText(context), sessions: context.sessions, blocks,
  };
  const task = mode === "focus"
    ? "Schlage für jeden gelieferten Entwurfsblock einen passenden Schwerpunkt in höchstens zwei kurzen Sätzen vor. Schreibe ihn in detail."
    : "Schlage für jeden gelieferten Entwurfsblock einen knappen, bearbeitbaren Einheitenrahmen als Markdown in detail vor. Verwende allgemeine Schwerpunkte, wenn für Übungen oder Belastung Angaben fehlen. Keine erfundenen Umfänge, Intensitäten, Distanzen oder Rettungssport-Disziplinen.";
  const [{ ConvexHttpClient }, { api }] = await Promise.all([import("convex/browser"), import("../../convex/_generated/api")]);
  const client = new ConvexHttpClient(url, { logger: false });
  const result = await client.action(api.coach.suggest, {
    message: `${task} Die Blöcke stehen für den sichtbaren lokalen Entwurf. Erhalte die Titel Entwurf 1 usw. unverändert, als Zuordnung. Kalenderdaten bleiben unverändert. Nutze das Ziel, den Sportbereich und die vorhandenen Fixpunkte als Kontext.`,
    history: [], plan, hierarchy: { root: plan, subplans: [], activeNodeId: "root" },
  });
  const texts = blocks.map(({ title }) => result.plan.blocks.find((block) => block.title === title)?.detail.trim() || "");
  if (!texts.some(Boolean)) throw new Error("Die KI konnte keinem Entwurf einen Vorschlag zuordnen.");
  return texts;
}
