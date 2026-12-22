import { sessionLevel } from "./planning.ts";
import type { SeasonPlan } from "./planning.ts";

export type PrintView = "plan" | "week" | "timeline";

// The calendar describes the containing plan; the unit view prints its text.
export function defaultPrintView(plan: SeasonPlan): PrintView {
  return plan.kind === "Mikrozyklus" ? "week" : sessionLevel(plan) ? "plan" : "timeline";
}
