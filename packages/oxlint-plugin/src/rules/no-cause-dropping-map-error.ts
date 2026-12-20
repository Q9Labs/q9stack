import { defineRule } from "@oxlint/plugins";
import { isEffectMember, unwrap } from "../ast.ts";

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid Effect.mapError callbacks that ignore the original error." },
    messages: {
      dropped: "Preserve the incoming error/cause in `Effect.mapError` instead of dropping it.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (!isEffectMember(callee, "mapError")) return;
        const mapper = node.arguments[node.arguments.length - 1];
        if (
          mapper !== undefined &&
          (mapper.type === "ArrowFunctionExpression" || mapper.type === "FunctionExpression") &&
          mapper.params.length === 0
        ) {
          context.report({ node: mapper, messageId: "dropped" });
        }
      },
    };
  },
});
