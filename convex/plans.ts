import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { planNode, seasonPlan } from "./schema";

const accessKeyValidator = v.string();

export const get = query({
  args: { id: v.id("plans"), accessKey: accessKeyValidator },
  handler: async (ctx, { id, accessKey }) => {
    const record = await ctx.db.get("plans", id);
    if (!record || record.accessKey !== accessKey) return null;
    return { plan: record.plan, subplans: record.subplans ?? [], updatedAt: record.updatedAt };
  },
});

export const create = mutation({
  args: { accessKey: accessKeyValidator, ownerKey: accessKeyValidator, plan: seasonPlan, subplans: v.optional(v.array(planNode)) },
  handler: async (ctx, { accessKey, ownerKey, plan, subplans }) => {
    if (accessKey.length < 40 || ownerKey.length < 40) throw new Error("Invalid access key");
    return await ctx.db.insert("plans", {
      accessKey,
      ownerKey,
      plan,
      subplans: subplans ?? [],
      updatedAt: Date.now(),
    });
  },
});

export const save = mutation({
  args: { id: v.id("plans"), accessKey: accessKeyValidator, plan: seasonPlan, subplans: v.optional(v.array(planNode)) },
  handler: async (ctx, { id, accessKey, plan, subplans }) => {
    const record = await ctx.db.get("plans", id);
    if (!record || record.accessKey !== accessKey) {
      throw new Error("Plan not found or access denied");
    }
    await ctx.db.patch("plans", id, { plan, subplans: subplans ?? [], updatedAt: Date.now() });
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("plans"), ownerKey: accessKeyValidator },
  handler: async (ctx, { id, ownerKey }) => {
    const record = await ctx.db.get("plans", id);
    if (!record || record.ownerKey !== ownerKey) return null;
    await ctx.db.delete("plans", id);
    return null;
  },
});

export const rotateAccessKey = mutation({
  args: { id: v.id("plans"), ownerKey: accessKeyValidator, accessKey: accessKeyValidator },
  handler: async (ctx, { id, ownerKey, accessKey }) => {
    const record = await ctx.db.get("plans", id);
    if (!record || record.ownerKey !== ownerKey || accessKey.length < 40) {
      throw new Error("Plan not found or access denied");
    }
    await ctx.db.patch("plans", id, { accessKey, updatedAt: Date.now() });
    return null;
  },
});
