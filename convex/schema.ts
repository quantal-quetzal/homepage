import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const planBlock = v.object({
  title: v.string(),
  dates: v.string(),
  focus: v.string(),
  detail: v.string(),
  plannedVolume: v.optional(v.number()),
  loadZone: v.optional(v.number()),
  individualNote: v.optional(v.string()),
});

export const seasonPlan = v.object({
  title: v.string(),
  kind: v.union(
    v.literal("Saisonplan"),
    v.literal("Einheitenplanung"),
    v.literal("Mehrjahresplanung"),
    v.literal("Analyse"),
    v.literal("Jahresplan"),
    v.literal("Makrozyklus"),
    v.literal("Mesoplan"),
    v.literal("Mikrozyklus"),
    v.literal("Trainingseinheit"),
    v.literal("Trainingsplan"),
  ),
  volumeUnit: v.optional(v.string()),
  weeklyVolume: v.optional(v.string()),
  microcycleDays: v.optional(v.number()),
  loadZone: v.optional(v.number()),
  individualNote: v.optional(v.string()),
  group: v.string(),
  sport: v.string(),
  start: v.string(),
  end: v.string(),
  goal: v.string(),
  sessions: v.string(),
  dates: v.string(),
  constraints: v.string(),
  blocks: v.array(planBlock),
});

export const planNode = v.object({
  id: v.string(),
  parentId: v.string(),
  plan: seasonPlan,
});

export default defineSchema({
  plans: defineTable({
    accessKey: v.string(),
    ownerKey: v.optional(v.string()),
    // Kept optional so previously stored records remain compatible.
    lastChatAt: v.optional(v.number()),
    chatDay: v.optional(v.string()),
    chatCount: v.optional(v.number()),
    plan: seasonPlan,
    subplans: v.optional(v.array(planNode)),
    updatedAt: v.number(),
  }),
});
