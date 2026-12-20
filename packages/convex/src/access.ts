import type { WorkspaceFailure } from "@q9stack/domain";
import type { GenericQueryCtx } from "convex/server";
import { ConvexError } from "convex/values";
import type { DataModel } from "./_generated/dataModel";

/** Convex redacts plain errors in production, so a failure the user must see is a ConvexError. */
export const workspaceError = (
  code: WorkspaceFailure["code"],
  message: string,
): ConvexError<WorkspaceFailure> => new ConvexError({ code, message });

export interface AuthenticatedIdentity {
  readonly subject: string;
  readonly email: string | null;
}

export const requireIdentity = async (
  ctx: Pick<GenericQueryCtx<DataModel>, "auth">,
): Promise<AuthenticatedIdentity> => {
  const identity = await ctx.auth.getUserIdentity();
  if (identity === null) {
    throw workspaceError("unauthenticated", "Authentication required.");
  }
  return {
    subject: identity.subject,
    email: identity.email ?? null,
  };
};

/** Marks a public Convex endpoint as deliberately unauthenticated with a reviewed reason. */
export const publicAuthExempt = (_reason: string): void => {
  // Intentionally a no-op marker verified statically by q9/require-auth-check-in-public-fn.
};
