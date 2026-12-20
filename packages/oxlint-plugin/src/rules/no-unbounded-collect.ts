import { defineRule } from "@oxlint/plugins";
import { hasCommentAbove, memberName, unwrap } from "../ast.ts";

export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Forbid unbounded .collect() on Convex queries without an explicit bound.",
    },
    messages: {
      unbounded:
        "Use `.take(limit)`, `.first()`, or `.paginate()` instead of unbounded `.collect()`.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (callee.type !== "MemberExpression" || memberName(callee) !== "collect") return;
        if (!hasCommentAbove(context, node)) {
          context.report({ node: callee.property, messageId: "unbounded" });
        }
      },
    };
  },
});
