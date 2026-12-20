import { defineRule } from "@oxlint/plugins";
import { hasKey, isEffectMember, unwrap } from "../ast.ts";

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Require bounded retry schedules on Effect.retry." },
    messages: {
      unbounded: "Bound `Effect.retry` with an explicit schedule or `{ times }` cap.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (!isEffectMember(callee, "retry")) return;
        const hasBound = node.arguments.some(
          (arg) =>
            arg.type !== "SpreadElement" &&
            (hasKey(arg, "schedule") || hasKey(arg, "times") || arg.type !== "ObjectExpression"),
        );
        if (node.arguments.length === 0 || !hasBound) {
          context.report({ node, messageId: "unbounded" });
        }
      },
    };
  },
});
