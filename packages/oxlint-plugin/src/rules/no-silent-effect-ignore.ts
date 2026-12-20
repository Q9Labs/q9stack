import { defineRule } from "@oxlint/plugins";
import { hasCommentAbove, isEffectMember, unwrap } from "../ast.ts";

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Require an adjacent reason comment before Effect.ignore." },
    messages: {
      silent:
        "Add a comment directly above `Effect.ignore` explaining why errors are safe to discard.",
    },
  },
  create(context) {
    return {
      MemberExpression(node) {
        if (isEffectMember(node, "ignore") && !hasCommentAbove(context, node)) {
          context.report({ node: unwrap(node), messageId: "silent" });
        }
      },
    };
  },
});
