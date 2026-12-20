import { defineRule } from "@oxlint/plugins";
import { isEffectMember, unwrap } from "../ast.ts";

export default defineRule({
  meta: {
    type: "problem",
    docs: { description: "Prefer Effect.tryPromise over Effect.promise for fallible async work." },
    messages: {
      infallible: "Use `Effect.tryPromise` with a typed error instead of `Effect.promise`.",
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = unwrap(node.callee);
        if (isEffectMember(callee, "promise")) {
          context.report({ node, messageId: "infallible" });
        }
      },
    };
  },
});
