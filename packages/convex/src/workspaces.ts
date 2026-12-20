import * as Option from "effect/Option";
import { parseWorkspaceName, parseWorkspaceSlug } from "@q9stack/domain";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireIdentity, workspaceError } from "./access.ts";
import { observer, reportUnexpected } from "./observability.ts";

export const MAX_WORKSPACES_PER_OWNER = 50;

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    return ctx.db
      .query("workspaces")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", identity.subject))
      .take(MAX_WORKSPACES_PER_OWNER);
  },
});

export const create = mutation({
  args: {
    slug: v.string(),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    const parsedSlug = parseWorkspaceSlug(args.slug);
    if (Option.isNone(parsedSlug)) {
      throw workspaceError("invalid_slug", "Invalid workspace slug.");
    }
    const parsedName = parseWorkspaceName(args.name);
    if (Option.isNone(parsedName)) {
      throw workspaceError("invalid_name", "Workspace name must be 1 to 80 characters.");
    }
    const owned = await ctx.db
      .query("workspaces")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", identity.subject))
      .take(MAX_WORKSPACES_PER_OWNER);
    if (owned.length >= MAX_WORKSPACES_PER_OWNER) {
      throw workspaceError(
        "workspace_limit",
        `You can own at most ${MAX_WORKSPACES_PER_OWNER} workspaces.`,
      );
    }
    const existing = await ctx.db
      .query("workspaces")
      .withIndex("by_slug", (q) => q.eq("slug", parsedSlug.value))
      .first();
    if (existing !== null) {
      throw workspaceError("slug_taken", "Workspace slug is already taken.");
    }
    const workspaceId = await reportUnexpected("workspace.create_failed", () =>
      ctx.db.insert("workspaces", {
        slug: parsedSlug.value,
        name: parsedName.value,
        ownerUserId: identity.subject,
        createdAt: Date.now(),
      }),
    );
    observer.log("info", "workspace.created", {
      workspaceId,
      slug: parsedSlug.value,
      ownerUserId: identity.subject,
    });
    return workspaceId;
  },
});
