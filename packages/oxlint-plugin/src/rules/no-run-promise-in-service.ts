import { defineRule } from "@oxlint/plugins";
import { isEffectMember, unwrap } from "../ast.ts";

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Forbid Effect.runPromise inside shared/domain libraries." },
    messages: {
      edgeOnly: "Run effects at the application entrypoint, not inside library/domain modules.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (isEffectMember(callee, "runPromise")) {
          context.report({ node, messageId: "edgeOnly" });
        }
      },
    };
  },
});
